import "server-only";
import type { Prisma } from "@prisma/client";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/db";
import { orderPaidToVk, orderReceipt } from "@/lib/emails/templates";
import { formatRupees, MAX_PAISE } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import {
  activeProvider,
  createProviderOrder,
  paymentSecret,
  PaymentSetupError,
  simulatedPaymentId,
  type PaymentProviderName,
  simulatorAllowed,
} from "@/lib/payments/provider";
import { hmacHex, verifyPaymentSignature } from "@/lib/payments/signature";
import { ITEM_CATEGORY_LABELS } from "@/lib/orders";
import {
  defaultShopSettings,
  lineKey,
  priceLine,
  shippingFor,
  type CartLine,
  type ShopSettings,
} from "@/lib/shop";
import { newTrackingToken } from "@/lib/token";
import type { CheckoutInput } from "@/lib/validation/shop";
import { visibleShopProduct } from "./shop-catalog";
import { afterCommit } from "./after-commit";
import { recordAudit } from "./audit";
import { nextNumber } from "./counter";
import { adminNotifyEmails, sendEmail } from "./mailer";
import { eventData, OrderActionError, trackingUrl } from "./order-shared";

const HOLD_MINUTES = 30;

export async function getShopSettings(): Promise<ShopSettings> {
  "use cache";
  cacheTag("settings");
  cacheLife("hours");
  const row = await prisma.setting.findUnique({ where: { key: "shop" } });
  const value = (row?.value ?? {}) as Partial<ShopSettings>;
  return { ...defaultShopSettings, ...value };
}

const productSelect = {
  id: true,
  name: true,
  slug: true,
  summary: true,
  inFurnished: true,
  inSemiFurnished: true,
  furnishedPriceMode: true,
  furnishedPrice: true,
  semiBasePrice: true,
  semiPolishPrice: true,
  semiPolishExtraDays: true,
  dispatchDays: true,
  stock: true,
  images: { orderBy: { sortOrder: "asc" }, take: 1, select: { storageKey: true, alt: true } },
} satisfies Prisma.ProductSelect;

export type PricedCartLine = CartLine & {
  key: string;
  name: string;
  slug: string | null;
  spec: string;
  imageUrl: string | null;
  maxQty: number | null;
  unitPrice: number;
  polishPrice: number;
  lineTotal: number;
  problem: string | null;
};

export async function priceCart(lines: CartLine[]) {
  const merged = new Map<string, CartLine>();
  for (const line of lines) {
    const key = lineKey(line);
    const existing = merged.get(key);
    merged.set(
      key,
      existing
        ? { ...existing, qty: Math.min(20, existing.qty + line.qty) }
        : { ...line, polish: line.channel === "SEMI_FURNISHED" && line.polish },
    );
  }
  const ids = [...new Set([...merged.values()].map((l) => l.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: ids }, ...visibleShopProduct },
    select: productSelect,
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  const priced: PricedCartLine[] = [];
  for (const [key, line] of merged) {
    const product = byId.get(line.productId);
    const result = product
      ? priceLine(product, line)
      : { ok: false as const, reason: "This piece is no longer available" };
    priced.push({
      ...line,
      key,
      name: product?.name ?? "Unavailable piece",
      slug: product?.slug ?? null,
      spec: product?.summary ?? "",
      imageUrl: mediaUrl(product?.images[0]?.storageKey),
      maxQty: line.channel === "FURNISHED" ? (product?.stock ?? null) : null,
      unitPrice: result.ok ? result.unitPrice : 0,
      polishPrice: result.ok ? result.polishPrice : 0,
      lineTotal: result.ok ? result.lineTotal : 0,
      problem: result.ok ? null : result.reason,
    });
  }
  const valid = priced.filter((l) => !l.problem);
  const items = valid.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
  const polishing = valid.reduce((sum, l) => sum + l.polishPrice * l.qty, 0);
  return {
    lines: priced,
    count: valid.reduce((n, l) => n + l.qty, 0),
    items,
    polishing,
    subtotal: items + polishing,
  };
}

export async function releaseExpiredHolds() {
  const expired = await prisma.order.findMany({
    where: { paymentStatus: "PENDING", holdExpiresAt: { lt: new Date() } },
    select: { id: true },
    take: 50,
  });
  for (const order of expired) await failCheckout(order.id, "Payment not completed in time");
}

export async function restock(tx: Prisma.TransactionClient, orderId: string) {
  const items = await tx.orderItem.findMany({
    where: { orderId, stockReserved: true, productId: { not: null } },
    select: { productId: true, quantity: true },
  });
  for (const item of items) {
    await tx.product.updateMany({
      where: { id: item.productId!, stock: { not: null } },
      data: { stock: { increment: item.quantity } },
    });
  }
  await tx.orderItem.updateMany({
    where: { orderId, stockReserved: true },
    data: { stockReserved: false },
  });
  return items.length > 0;
}

export async function failCheckout(orderId: string, reason: string) {
  return prisma.$transaction(async (tx) => {
    const changed = await tx.order.updateMany({
      where: { id: orderId, paymentStatus: "PENDING" },
      data: {
        paymentStatus: "FAILED",
        status: "CANCELLED",
        cancelledAt: new Date(),
        cancelReason: reason,
        statusChangedAt: new Date(),
        holdExpiresAt: null,
      },
    });
    if (changed.count === 0) return false;
    await restock(tx, orderId);
    await tx.payment.updateMany({
      where: { orderId, status: "CREATED" },
      data: { status: "FAILED", failureReason: reason },
    });
    await tx.orderEvent.create({
      data: eventData(
        orderId,
        "PAYMENT_FAILED",
        `Payment not completed: ${reason}. Stock released.`,
        { type: "SYSTEM" },
      ),
    });
    await recordAudit(
      {
        actorType: "SYSTEM",
        entity: "order",
        entityId: orderId,
        action: "payment-failed",
        after: { reason, stockReleased: true },
      },
      tx,
    );
    return true;
  });
}

export async function startCheckout(lines: CartLine[], input: CheckoutInput) {
  const provider = activeProvider();
  if (!provider)
    throw new PaymentSetupError(
      "Online payment is not available right now. Please WhatsApp us to order.",
    );
  await releaseExpiredHolds();
  const cart = await priceCart(lines);
  const problem = cart.lines.find((l) => l.problem);
  if (problem)
    throw new OrderActionError(`${problem.name}: ${problem.problem}. Please update your cart.`);
  if (cart.lines.length === 0) throw new OrderActionError("Your cart is empty.");
  const settings = await getShopSettings();
  if (input.delivery === "PICKUP" && !settings.pickupEnabled)
    throw new OrderActionError("Pick-up is not available right now.");
  const shippingFee = shippingFor(cart.subtotal, input.delivery, settings);
  const total = cart.subtotal + shippingFee;
  if (total > MAX_PAISE)
    throw new OrderActionError("The order total is too large. Split the items into separate orders.");
  const tax = new Map(
    (
      await prisma.product.findMany({
        where: { id: { in: cart.lines.map((l) => l.productId) } },
        select: { id: true, hsnCode: true, gstRatePct: true },
      })
    ).map((p) => [p.id, p]),
  );
  const title =
    cart.lines.length === 1
      ? `${cart.lines[0].name}${cart.lines[0].qty > 1 ? ` × ${cart.lines[0].qty}` : ""}`
      : `${cart.lines[0].name} + ${cart.lines.length - 1} more`;

  const order = await prisma.$transaction(async (tx) => {
    for (const line of cart.lines) {
      if (line.channel !== "FURNISHED" || line.maxQty == null) continue;
      const reserved = await tx.product.updateMany({
        where: { id: line.productId, stock: { gte: line.qty } },
        data: { stock: { decrement: line.qty } },
      });
      if (reserved.count === 0)
        throw new OrderActionError(`${line.name} just sold out. Please update your cart.`);
    }
    const orderNo = await nextNumber(tx, "order");
    const existing = await tx.customer.findUnique({ where: { phone: input.phone } });
    const customer = existing
      ? await tx.customer.update({
          where: { id: existing.id },
          data: {
            email: existing.email ?? input.email,
            city: existing.city ?? input.city,
            pin: existing.pin ?? input.pin,
          },
        })
      : await tx.customer.create({
          data: {
            name: input.name,
            phone: input.phone,
            email: input.email,
            city: input.city,
            pin: input.pin,
          },
        });
    const created = await tx.order.create({
      data: {
        orderNo,
        kind: "CATALOG",
        source: "WEBSITE",
        title,
        customerId: customer.id,
        contactName: input.name,
        contactPhone: input.phone,
        contactEmail: input.email,
        deliveryMethod: input.delivery,
        addressLine: input.address,
        city: input.city,
        state: input.state,
        pin: input.pin,
        gstin: input.gstin,
        subtotal: cart.subtotal,
        shippingFee,
        total,
        quotedPrice: total,
        paymentStatus: "PENDING",
        holdExpiresAt: new Date(Date.now() + HOLD_MINUTES * 60_000),
        whatsappOptIn: true,
        items: {
          create: cart.lines.map((l, i) => ({
            category: l.channel,
            productId: l.productId,
            productName: l.name,
            productSlug: l.slug,
            quantity: l.qty,
            stockReserved: l.channel === "FURNISHED" && l.maxQty !== null,
            unitPrice: l.unitPrice,
            polish: l.channel === "SEMI_FURNISHED" ? l.polish : null,
            polishPrice: l.channel === "SEMI_FURNISHED" ? l.polishPrice : null,
            lineTotal: l.lineTotal,
            sizeText: l.spec || null,
            hsnCode: tax.get(l.productId)?.hsnCode ?? null,
            gstRatePct: tax.get(l.productId)?.gstRatePct ?? settings.defaultGstRatePct,
            sortOrder: i,
          })),
        },
      },
    });
    await tx.trackingLink.create({ data: { orderId: created.id, token: newTrackingToken() } });
    await tx.orderEvent.create({
      data: eventData(
        created.id,
        "CREATED",
        "Online checkout started; waiting for payment",
        { type: "PUBLIC", name: input.name },
        { toStatus: "RECEIVED" },
      ),
    });
    await recordAudit(
      {
        actorType: "PUBLIC",
        actorName: input.name,
        entity: "order",
        entityId: created.id,
        action: "checkout-started",
        after: { orderNo, total, lines: cart.lines.length },
      },
      tx,
    );
    return created;
  });

  try {
    const providerOrder = await createProviderOrder(provider, total, order.orderNo);
    await prisma.payment.create({
      data: {
        orderId: order.id,
        provider,
        providerOrderId: providerOrder.id,
        amount: total,
        method: input.method,
      },
    });
    const link = await prisma.trackingLink.findFirstOrThrow({
      where: { orderId: order.id },
      select: { token: true },
    });
    return { orderNo: order.orderNo, token: link.token };
  } catch (error) {
    await failCheckout(order.id, "Payment could not be started");
    throw error;
  }
}

export async function getCheckoutForPayment(token: string) {
  const link = await prisma.trackingLink.findUnique({
    where: { token },
    select: {
      isActive: true,
      order: {
        select: {
          id: true,
          orderNo: true,
          total: true,
          contactName: true,
          contactPhone: true,
          contactEmail: true,
          paymentStatus: true,
          holdExpiresAt: true,
          payments: { orderBy: { createdAt: "desc" }, take: 1 },
        },
      },
    },
  });
  if (!link?.isActive) return null;
  const left = link.order.holdExpiresAt
    ? Math.floor((link.order.holdExpiresAt.getTime() - Date.now()) / 1000)
    : 0;
  return { ...link.order, holdSecondsLeft: Math.max(0, left) };
}

type PaidInput = {
  providerOrderId: string;
  paymentId: string;
  signature: string | null;
  method?: string | null;
  raw?: Prisma.InputJsonValue;
};

function findPayment(providerOrderId: string) {
  return prisma.payment.findUnique({
    where: { providerOrderId },
  });
}

// Checkout authenticates the customer's return. Only the captured webhook settles Razorpay.
export async function recordCheckoutReturn(
  orderId: string,
  input: { providerOrderId: string; paymentId: string; signature: string },
) {
  const payment = await findPayment(input.providerOrderId);
  if (!payment || payment.provider !== "RAZORPAY" || payment.orderId !== orderId)
    throw new OrderActionError("This payment does not match the order.");
  if (!verifyPaymentSignature(
    paymentSecret("RAZORPAY"),
    payment.providerOrderId,
    input.paymentId,
    input.signature,
  ))
    throw new OrderActionError("Payment signature did not match.");
  await prisma.payment.updateMany({
    where: { id: payment.id, status: { in: ["CREATED", "FAILED"] } },
    data: { signature: input.signature, providerPaymentId: input.paymentId },
  });
}

export async function markPaidFromWebhook(
  provider: PaymentProviderName,
  input: Omit<PaidInput, "signature"> & { amount: number; currency: string; status: string },
  origin: string,
) {
  const payment = await findPayment(input.providerOrderId);
  if (!payment || payment.provider !== provider) return null;
  if (input.amount !== payment.amount || input.currency !== "INR" || input.status !== "captured")
    throw new OrderActionError("Capture details do not match the payment.");
  return applyPaid(payment, { ...input, signature: null }, origin);
}

export async function recordPaymentFailure(
  provider: PaymentProviderName,
  providerOrderId: string,
  reason: string,
) {
  await prisma.payment.updateMany({
    where: { provider, providerOrderId, status: "CREATED" },
    data: { failureReason: reason.slice(0, 300) },
  });
}

export async function reserveAgain(tx: Prisma.TransactionClient, orderId: string) {
  const items = await tx.orderItem.findMany({
    where: { orderId, category: "FURNISHED", stockReserved: false },
    select: { productId: true, quantity: true },
  });
  if (items.length === 0) return true;
  if (items.some((item) => !item.productId)) return false;
  const ids = items.map((i) => i.productId!);
  const rows = await tx.$queryRaw<{ id: string; stock: number | null }[]>`
    SELECT id, stock FROM products WHERE id = ANY(${ids}) FOR UPDATE`;
  const stock = new Map(rows.map((r) => [r.id, r.stock]));
  const needed = new Map<string, number>();
  for (const i of items) needed.set(i.productId!, (needed.get(i.productId!) ?? 0) + i.quantity);
  for (const [id, qty] of needed) {
    const left = stock.get(id);
    if (left === undefined || (left !== null && left < qty)) return false;
  }
  for (const [id, qty] of needed)
    await tx.product.updateMany({
      where: { id, stock: { not: null } },
      data: { stock: { decrement: qty } },
    });
  const reservedIds = rows.filter((row) => row.stock !== null).map((row) => row.id);
  await tx.orderItem.updateMany({
    where: { orderId, category: "FURNISHED", productId: { in: reservedIds } },
    data: { stockReserved: true },
  });
  return true;
}

async function applyPaid(
  payment: NonNullable<Awaited<ReturnType<typeof findPayment>>>,
  { paymentId, signature, method, raw }: PaidInput,
  origin: string,
) {
  if (payment.status === "PAID") return { orderId: payment.orderId, alreadyPaid: true };

  const now = new Date();
  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM orders WHERE id = ${payment.orderId} FOR UPDATE`;
    const changed = await tx.payment.updateMany({
      where: { id: payment.id, status: { in: ["CREATED", "FAILED"] } },
      data: {
        status: "PAID",
        providerPaymentId: paymentId,
        signature: signature ?? undefined,
        failureReason: null,
        method: method ?? payment.method,
        raw,
      },
    });
    if (changed.count === 0) return null;
    const order = await tx.order.findUniqueOrThrow({
      where: { id: payment.orderId },
      select: {
        paymentStatus: true,
        status: true,
        events: {
          where: { type: "CANCELLED" },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { actorType: true },
        },
      },
    });
    let note: string | null = null;
    if (order.paymentStatus === "PAID") {
      note = "A second payment arrived for an order that was already paid — refund one of them.";
    } else if (order.paymentStatus !== "PENDING") {
      if (order.events[0]?.actorType === "STAFF")
        note = "Payment arrived after VK cancelled this order — refund it or reopen the order.";
      else if (!(await reserveAgain(tx, payment.orderId)))
        note =
          "Payment arrived after the hold expired and the piece is no longer in stock — refund the customer or restock.";
    }
    const confirm = note === null;
    const shop = await getShopSettings();
    await tx.order.update({
      where: { id: payment.orderId },
      data: {
        invoiceSeller: {
          legalName: shop.legalName,
          gstin: shop.gstin,
          address: shop.address,
          state: shop.state,
          shippingGstRatePct: shop.defaultGstRatePct,
        },
      },
    });
    await tx.order.update({
      where: { id: payment.orderId },
      data: confirm
        ? {
            paymentStatus: "PAID",
            status: "CONFIRMED",
            statusChangedAt: now,
            paidAt: now,
            holdExpiresAt: null,
            cancelledAt: null,
            cancelReason: null,
            advanceReceived: payment.amount,
          }
        : {
            paymentStatus: "PAID",
            paidAt: now,
            holdExpiresAt: null,
            advanceReceived: payment.amount,
          },
    });
    await tx.orderEvent.create({
      data: eventData(
        payment.orderId,
        "PAYMENT_RECEIVED",
        `Payment of ${formatRupees(payment.amount)} received online (${paymentId})${note ? `. ${note}` : ""}`,
        { type: "SYSTEM" },
        confirm ? { fromStatus: order.status, toStatus: "CONFIRMED" } : {},
      ),
    });
    await recordAudit(
      {
        actorType: "SYSTEM",
        entity: "payment",
        entityId: payment.id,
        action: confirm ? "paid" : "paid-needs-attention",
        before: { orderStatus: order.status, paymentStatus: order.paymentStatus },
        after: { paymentId, note },
      },
      tx,
    );
    return { note };
  });
  if (result)
    await afterCommit("paid emails", () => sendPaidEmails(payment.orderId, origin, result.note));
  return { orderId: payment.orderId, alreadyPaid: !result };
}

async function sendPaidEmails(orderId: string, origin: string, note: string | null = null) {
  const order = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    include: {
      items: { orderBy: { sortOrder: "asc" } },
      trackingLinks: { where: { isActive: true }, orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  const token = order.trackingLinks[0]?.token;
  const data = {
    orderNo: order.orderNo,
    name: order.contactName,
    phone: order.contactPhone,
    email: order.contactEmail,
    lines: order.items.map((i) => ({
      label: `${i.productName} · ${ITEM_CATEGORY_LABELS[i.category]}${i.polish ? " · Polish: Yes" : ""} · qty ${i.quantity}`,
      amount: formatRupees(i.lineTotal ?? 0),
    })),
    shipping: order.shippingFee ? formatRupees(order.shippingFee) : "Free",
    total: formatRupees(order.total),
    trackingUrl: token ? trackingUrl(origin, token) : null,
    invoiceUrl: token ? `${origin}/orders/${order.orderNo}/invoice?t=${token}` : null,
    adminUrl: `${origin}/admin/orders/${order.orderNo}`,
  };
  const related = { type: "order", id: order.id };
  await Promise.all([
    note
      ? null
      : sendEmail({
          to: order.contactEmail,
          email: orderReceipt(data),
          template: "order-receipt",
          related,
        }),
    sendEmail({
      to: await adminNotifyEmails(),
      email: orderPaidToVk({ ...data, attention: note }),
      template: note ? "order-paid-needs-attention" : "order-paid-to-vk",
      related,
    }),
  ]);
}

export async function simulatePayment(
  providerOrderId: string,
  outcome: "pay" | "fail",
  origin: string,
) {
  const payment = await findPayment(providerOrderId);
  if (!simulatorAllowed() || !payment || payment.provider !== "SIMULATOR")
    throw new OrderActionError("Unknown payment.");
  if (outcome === "fail") {
    await failCheckout(payment.orderId, "Payment declined");
    return null;
  }
  const paymentId = simulatedPaymentId();
  const signature = hmacHex(paymentSecret("SIMULATOR"), `${providerOrderId}|${paymentId}`);
  await applyPaid(
    payment,
    { providerOrderId, paymentId, signature, method: payment.method ?? "upi" },
    origin,
  );
  return { paymentId, signature };
}

export async function markRefunded(
  orderId: string,
  note: string,
  actor: { id: string; name: string },
) {
  const payment = await prisma.payment.findFirst({
    where: { orderId, status: "PAID" },
    orderBy: { createdAt: "desc" },
  });
  if (!payment) throw new OrderActionError("There is no paid online payment on this order.");
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM orders WHERE id = ${orderId} FOR UPDATE`;
    const changed = await tx.payment.updateMany({
      where: { id: payment.id, status: "PAID" },
      data: { status: "REFUNDED", refundNote: note },
    });
    if (changed.count === 0) throw new OrderActionError("This payment is already marked refunded.");
    const order = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      select: { status: true },
    });
    const restocked = !["SHIPPED", "DELIVERED"].includes(order.status) && (await restock(tx, orderId));
    await tx.order.update({ where: { id: orderId }, data: { paymentStatus: "REFUNDED" } });
    await tx.orderEvent.create({
      data: eventData(
        orderId,
        "PAYMENT_REFUNDED",
        `Marked refunded: ${note}${restocked ? " Stock put back." : ""}`,
        { type: "STAFF", id: actor.id, name: actor.name },
      ),
    });
    await recordAudit(
      {
        actorType: "STAFF",
        actorId: actor.id,
        actorName: actor.name,
        entity: "order",
        entityId: orderId,
        action: "refunded",
        before: { paymentId: payment.id, status: payment.status },
        after: { paymentId: payment.id, status: "REFUNDED", note, restocked },
      },
      tx,
    );
  });
}

export async function getConfirmedOrder(token: string) {
  const link = await prisma.trackingLink.findUnique({
    where: { token },
    select: {
      isActive: true,
      order: {
        include: {
          items: {
            orderBy: { sortOrder: "asc" },
            include: {
              product: {
                select: {
                  dispatchDays: true,
                  semiPolishExtraDays: true,
                  images: { orderBy: { sortOrder: "asc" }, take: 1, select: { storageKey: true } },
                },
              },
            },
          },
          payments: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
    },
  });
  return link?.isActive ? link.order : null;
}

export async function getInvoiceOrder(orderNo: string) {
  return prisma.order.findUnique({
    where: { orderNo },
    include: {
      items: { orderBy: { sortOrder: "asc" } },
      payments: {
        where: { status: { in: ["PAID", "REFUNDED"] } },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      trackingLinks: { where: { isActive: true }, select: { token: true } },
    },
  });
}
