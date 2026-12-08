import "server-only";
import { startOfIstMonth } from "@/lib/work";
import type { ItemCategory, OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { orderConfirmation, orderToVk, type OrderEmailData } from "@/lib/emails/templates";
import { MAX_PAISE } from "@/lib/format";
import { formatSize, joinParts, ORDER_KIND_LABELS, splitCityPin } from "@/lib/orders";
import { newTrackingToken } from "@/lib/token";
import type { AdminOrderInput, FreeOrderInput } from "@/lib/validation/order";
import { afterCommit } from "./after-commit";
import { recordAudit } from "./audit";
import { releaseExpiredHolds } from "./shop";
import { nextNumber } from "./counter";
import { adminNotifyEmails, sendEmail } from "./mailer";
import { cleanupUnclaimedUploads, verifyOrderFiles } from "./order-files";
import {
  createAttachments,
  eventData,
  OrderActionError,
  trackingUrl,
  type OrderActor,
  upsertCustomer,
} from "./order-shared";
import { getFreeOrderSettings } from "./settings";
import { emailTrackingLink } from "./tracking-links";

function shorten(text: string, max: number) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ") > max * 0.6 ? cut.lastIndexOf(" ") : max).replace(/[,.;:\s]+$/, "")}…`;
}

function requestSummary(
  order: {
    items: {
      itemType: string | null;
      productName: string;
      quantity: number;
      wood: string | null;
      finish: string | null;
      width: unknown;
      height: unknown;
      depth: unknown;
      sizeUnit: string | null;
      sizeText: string | null;
    }[];
    city: string | null;
    pin: string | null;
    neededBy: Date | null;
    budgetRange: string | null;
  },
  fileNames: string[],
): [string, string | null][] {
  const item = order.items[0];
  return [
    ["Item", item ? joinParts(item.itemType, item.productName) : null],
    ["Size", item ? joinParts(formatSize(item), `qty ${item.quantity}`) : null],
    ["Wood / finish", item ? joinParts(item.wood, item.finish) : null],
    ["Files", fileNames.length ? fileNames.join(", ") : null],
    ["Deliver to", joinParts(order.city, order.pin)],
    ["Needed by", order.neededBy ? order.neededBy.toISOString().slice(0, 10) : null],
    ["Budget", order.budgetRange],
  ];
}

export async function submitFreeOrder(input: FreeOrderInput, origin: string) {
  const files = await verifyOrderFiles(input.files);
  const { city, pin } = splitCityPin(input.cityPin);
  const actor: OrderActor = { type: "PUBLIC", name: input.name };
  const title = shorten(input.description, 60);

  const result = await prisma.$transaction(async (tx) => {
    const orderNo = await nextNumber(tx, "freeOrder");
    const customer = await upsertCustomer(
      tx,
      { name: input.name, phone: input.phone, email: input.email, city, pin },
      false,
    );
    const order = await tx.order.create({
      data: {
        orderNo,
        kind: "FREE_ORDER",
        source: "WEBSITE",
        title,
        customerId: customer.id,
        contactName: input.name,
        contactPhone: input.phone,
        contactEmail: input.email,
        city,
        pin,
        neededBy: input.neededBy,
        budgetRange: input.budget,
        whatsappOptIn: input.whatsappOptIn,
        items: {
          create: {
            category: "FREE",
            productName: title,
            itemType: input.itemType,
            description: input.description,
            quantity: input.quantity,
            width: input.width,
            height: input.height,
            depth: input.depth,
            sizeUnit: input.width || input.height || input.depth ? input.sizeUnit : null,
            wood: input.wood,
            finish: input.finish,
          },
        },
      },
      include: { items: true },
    });
    await createAttachments(tx, order.id, files, actor);
    const token = newTrackingToken();
    await tx.trackingLink.create({ data: { orderId: order.id, token } });
    await tx.orderEvent.create({
      data: eventData(order.id, "CREATED", "Order received from website", actor, {
        toStatus: "RECEIVED",
      }),
    });
    await recordAudit(
      { actorType: "PUBLIC", entity: "order", entityId: order.id, action: "created" },
      tx,
    );
    return { order, token };
  });

  const { order, token } = result;
  try {
    await notifyFreeOrder(order, token, input.description, files, origin);
  } catch (error) {
    console.error("free order notifications failed", order.orderNo, error);
  }
  void cleanupUnclaimedUploads();
  return { orderNo: order.orderNo, token };
}

async function notifyFreeOrder(
  order: Prisma.OrderGetPayload<{ include: { items: true } }>,
  token: string,
  description: string,
  files: { fileName: string }[],
  origin: string,
) {
  const settings = await getFreeOrderSettings();
  const data: OrderEmailData = {
    orderNo: order.orderNo,
    kindLabel: ORDER_KIND_LABELS.FREE_ORDER,
    title: order.title,
    name: order.contactName,
    phone: order.contactPhone,
    email: order.contactEmail,
    summary: [
      ["Description", description],
      ...requestSummary(
        order,
        files.map((f) => f.fileName),
      ),
    ],
    trackingUrl: trackingUrl(origin, token),
    adminUrl: `${origin}/admin/orders/${order.orderNo}`,
  };
  const related = { type: "order", id: order.id };
  await Promise.all([
    sendEmail({
      to: await adminNotifyEmails(),
      email: orderToVk(data),
      template: "order-to-vk",
      related,
    }),
    sendEmail({
      to: order.contactEmail,
      email: orderConfirmation({ ...data, replyTarget: settings.replyTarget }),
      template: "order-confirmation",
      related,
    }),
  ]);
}

function priceFor(
  product: {
    furnishedPriceMode: string | null;
    furnishedPrice: number | null;
    semiBasePrice: number | null;
    semiPolishPrice: number | null;
  },
  category: ItemCategory,
  polish: boolean | null,
) {
  if (category === "FURNISHED")
    return {
      unitPrice: product.furnishedPriceMode === "FIXED" ? product.furnishedPrice : null,
      polishPrice: null,
    };
  return { unitPrice: product.semiBasePrice, polishPrice: polish ? product.semiPolishPrice : null };
}

export async function createAdminOrder(input: AdminOrderInput, actor: OrderActor, origin: string) {
  const files = await verifyOrderFiles(input.files);
  const { city, pin } = input.cityPin ? splitCityPin(input.cityPin) : { city: null, pin: null };

  const enquiry = input.enquiryRef
    ? await prisma.enquiry.findUnique({
        where: { refNo: input.enquiryRef },
        select: { id: true, refNo: true, convertedOrderId: true },
      })
    : null;
  if (input.enquiryRef && !enquiry)
    throw new OrderActionError("The selected enquiry no longer exists.");
  if (enquiry?.convertedOrderId)
    throw new OrderActionError(`Enquiry ${enquiry.refNo} already has an order.`);

  let item: Prisma.OrderItemCreateWithoutOrderInput;
  let title: string;
  let computedTotal: number | null = null;
  if (input.category === "FREE") {
    title = shorten(input.description ?? "Free Order", 60);
    item = {
      category: "FREE",
      productName: title,
      description: input.description,
      sizeText: input.sizeText,
      quantity: input.quantity,
    };
  } else {
    const product = await prisma.product.findFirst({
      where: {
        id: input.productId ?? "",
        archivedAt: null,
        ...(input.category === "FURNISHED" ? { inFurnished: true } : { inSemiFurnished: true }),
      },
    });
    if (!product) throw new OrderActionError("That product is not available in this category.");
    const polish = input.category === "SEMI_FURNISHED" ? (input.polish ?? false) : null;
    const { unitPrice, polishPrice } = priceFor(product, input.category, polish);
    const lineTotal = unitPrice == null ? null : (unitPrice + (polishPrice ?? 0)) * input.quantity;
    if (lineTotal != null && lineTotal > MAX_PAISE)
      throw new OrderActionError("The line total is too large. Split the quantity into separate orders.");
    computedTotal = lineTotal;
    title = `${product.name}${input.quantity > 1 ? ` × ${input.quantity}` : ""}`;
    item = {
      category: input.category,
      product: { connect: { id: product.id } },
      productName: product.name,
      productSlug: product.slug,
      quantity: input.quantity,
      unitPrice,
      polish,
      polishPrice,
      lineTotal,
      sizeText: input.sizeText,
    };
  }

  const quotedPrice = input.quotedPrice ?? computedTotal;
  if (quotedPrice != null && (input.advanceReceived ?? 0) > quotedPrice)
    throw new OrderActionError("Advance can't be more than the order price.");
  const kind = input.category === "FREE" ? "FREE_ORDER" : "CATALOG";
  const source = enquiry ? "ENQUIRY" : input.source;

  const { order, token } = await prisma.$transaction(async (tx) => {
    const orderNo = await nextNumber(tx, kind === "FREE_ORDER" ? "freeOrder" : "order");
    const customer = await upsertCustomer(
      tx,
      { name: input.name, phone: input.phone, email: input.email, city, pin },
      true,
    );
    const created = await tx.order.create({
      data: {
        orderNo,
        kind,
        source,
        title,
        customerId: customer.id,
        contactName: input.name,
        contactPhone: input.phone,
        contactEmail: input.email,
        city,
        pin,
        status: input.status,
        quotedPrice,
        advanceReceived: input.advanceReceived ?? 0,
        subtotal: computedTotal ?? 0,
        total: quotedPrice ?? 0,
        promisedReadyDate: input.promisedReadyDate,
        createdById: actor.id ?? null,
        items: { create: item },
      },
    });
    await createAttachments(tx, created.id, files, actor);
    const linkToken = newTrackingToken();
    await tx.trackingLink.create({ data: { orderId: created.id, token: linkToken } });
    await tx.orderEvent.create({
      data: eventData(
        created.id,
        "CREATED",
        `Order created from ${enquiry ? `enquiry ${enquiry.refNo}` : source.toLowerCase()} by ${actor.name ?? "VK"}`,
        actor,
        { toStatus: input.status },
      ),
    });
    if (enquiry) {
      const linked = await tx.enquiry.updateMany({
        where: { id: enquiry.id, convertedOrderId: null },
        data: { convertedOrderId: created.id },
      });
      if (!linked.count) throw new OrderActionError(`Enquiry ${enquiry.refNo} already has an order.`);
    }
    await recordAudit(
      {
        actorType: actor.type,
        actorId: actor.id,
        entity: "order",
        entityId: created.id,
        action: "created",
      },
      tx,
    );
    return { order: created, token: linkToken };
  });

  if (input.shareLink && order.contactEmail)
    await afterCommit("tracking link email", () => emailTrackingLink(order.id, actor, origin));
  return { orderNo: order.orderNo, token };
}

export const ORDER_PAGE_SIZE = 20;

export type OrderListFilters = {
  status?: OrderStatus;
  q?: string;
  category?: ItemCategory;
  payment?: PaymentStatus;
  range?: "today" | "7d" | "30d" | "month" | "custom";
  from?: string;
  to?: string;
  assigned?: string;
  page?: number;
};

const IST_MS = 330 * 60_000;

function istDayStart(isoDay: string) {
  return new Date(Date.parse(`${isoDay}T00:00:00Z`) - IST_MS);
}

function createdBetween(
  { range, from, to }: Pick<OrderListFilters, "range" | "from" | "to">,
  now = new Date(),
): Prisma.DateTimeFilter | null {
  if (!range) return null;
  if (range === "today")
    return { gte: istDayStart(new Date(now.getTime() + IST_MS).toISOString().slice(0, 10)) };
  if (range === "month") return { gte: startOfIstMonth(now) };
  if (range === "custom") {
    if (!from && !to) return null;
    return {
      ...(from ? { gte: istDayStart(from) } : {}),
      ...(to ? { lt: new Date(istDayStart(to).getTime() + 86_400_000) } : {}),
    };
  }
  return { gte: new Date(now.getTime() - (range === "7d" ? 7 : 30) * 86_400_000) };
}

export function orderSearchWhere({
  q,
  category,
  payment,
  range,
  from,
  to,
  assigned,
}: OrderListFilters): Prisma.OrderWhereInput {
  const query = q?.trim();
  const digits = query?.replace(/\D/g, "");
  const created = createdBetween({ range, from, to });
  return {
    AND: [
      query
        ? {
            OR: [
              { orderNo: { contains: query, mode: "insensitive" } },
              { contactName: { contains: query, mode: "insensitive" } },
              { title: { contains: query, mode: "insensitive" } },
              { items: { some: { productName: { contains: query, mode: "insensitive" } } } },
              ...(digits && digits.length >= 3 ? [{ contactPhone: { contains: digits } }] : []),
            ],
          }
        : {},
      category ? { items: { some: { category } } } : {},
      payment ? { paymentStatus: payment } : {},
      created ? (payment === "PAID" ? { paidAt: created } : { createdAt: created }) : {},
      assigned === "unassigned"
        ? { workItems: { none: {} } }
        : assigned
          ? { workItems: { some: { assigneeId: assigned } } }
          : {},
    ],
  };
}

const listInclude = {
  items: { orderBy: { sortOrder: "asc" }, take: 1, select: { category: true, productName: true } },
  trackingLinks: { orderBy: { createdAt: "desc" }, take: 1, select: { isActive: true } },
  workItems: {
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { status: true, assignee: { select: { id: true, name: true } } },
  },
} satisfies Prisma.OrderInclude;

export async function listOrders(filters: OrderListFilters) {
  await releaseExpiredHolds();
  const search = orderSearchWhere(filters);
  const where: Prisma.OrderWhereInput = {
    AND: [search, filters.status ? { status: filters.status } : {}],
  };
  const page = Math.max(1, filters.page ?? 1);
  const [total, items, counts] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: listInclude,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * ORDER_PAGE_SIZE,
      take: ORDER_PAGE_SIZE,
    }),
    prisma.order.groupBy({ by: ["status"], where: search, _count: true }),
  ]);
  const byStatus = Object.fromEntries(counts.map((c) => [c.status, c._count])) as Partial<
    Record<OrderStatus, number>
  >;
  return {
    items,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / ORDER_PAGE_SIZE)),
    byStatus,
    all: counts.reduce((a, c) => a + c._count, 0),
  };
}

export async function exportOrders(filters: OrderListFilters) {
  const where: Prisma.OrderWhereInput = {
    AND: [orderSearchWhere(filters), filters.status ? { status: filters.status } : {}],
  };
  return prisma.order.findMany({
    where,
    include: listInclude,
    orderBy: { createdAt: "desc" },
  });
}

export async function getOrder(orderNo: string) {
  return prisma.order.findUnique({
    where: { orderNo },
    include: {
      customer: true,
      items: { orderBy: { sortOrder: "asc" } },
      attachments: { orderBy: { createdAt: "asc" } },
      events: { orderBy: { createdAt: "desc" }, take: 50 },
      notes: { orderBy: { createdAt: "desc" } },
      trackingLinks: { orderBy: { createdAt: "desc" }, take: 1 },
      enquiry: { select: { refNo: true } },
      createdBy: { select: { name: true } },
      payments: { orderBy: { createdAt: "desc" } },
      quoteRequest: { select: { quoteNo: true } },
    },
  });
}

export type OrderDetail = NonNullable<Awaited<ReturnType<typeof getOrder>>>;

export async function orderStatusCounts() {
  const rows = await prisma.order.groupBy({ by: ["status"], _count: true });
  return Object.fromEntries(rows.map((r) => [r.status, r._count])) as Partial<
    Record<OrderStatus, number>
  >;
}

export async function findCustomerByPhone(phone: string) {
  return prisma.customer.findUnique({
    where: { phone },
    select: {
      name: true,
      email: true,
      city: true,
      pin: true,
      _count: { select: { orders: true } },
    },
  });
}

export async function listOrderableProducts() {
  return prisma.product.findMany({
    where: { archivedAt: null, OR: [{ inFurnished: true }, { inSemiFurnished: true }] },
    select: {
      id: true,
      name: true,
      inFurnished: true,
      inSemiFurnished: true,
      furnishedPriceMode: true,
      furnishedPrice: true,
      semiBasePrice: true,
      semiPolishPrice: true,
    },
    orderBy: { name: "asc" },
  });
}

export async function getAttachment(id: string) {
  return prisma.attachment.findUnique({
    where: { id },
    select: {
      key: true,
      fileName: true,
      contentType: true,
      orderId: true,
      workItemId: true,
      quoteRequestId: true,
      visibleToCustomer: true,
      visibleToEmployee: true,
    },
  });
}
