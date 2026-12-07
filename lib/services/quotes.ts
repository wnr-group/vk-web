import "server-only";
import { Prisma, type QuoteStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { quoteRequestCopy, quoteRequestToVk, quoteSentToBuyer } from "@/lib/emails/wholesale";
import { formatRupeesExact } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { newTrackingToken } from "@/lib/token";
import { quotePricesSchema, type QuotePricesInput, type QuoteSubmitInput } from "@/lib/validation/wholesale";
import { quoteSummary } from "@/lib/wholesale";
import { afterCommit } from "./after-commit";
import { recordAudit } from "./audit";
import { nextNumber } from "./counter";
import { adminNotifyEmails, sendEmail } from "./mailer";
import { verifyOrderFiles } from "./order-files";
import { eventData, OrderActionError, upsertCustomer } from "./order-shared";
import { moqLabel, wholesaleWhere } from "./wholesale-catalogue";

export class QuoteError extends Error {}

const MAX_LINES = 40;
const MAX_AMOUNT = 2_000_000_000;

const itemInclude = {
  orderBy: { sortOrder: "asc" },
  include: {
    product: {
      select: {
        slug: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { storageKey: true } },
      },
    },
  },
} satisfies Prisma.QuoteRequest$itemsArgs;

function mapItems(
  items: Prisma.QuoteItemGetPayload<{ include: (typeof itemInclude)["include"] }>[],
) {
  return items.map((i) => ({
    id: i.id,
    productId: i.productId,
    slug: i.product?.slug ?? null,
    name: i.productName,
    spec: i.spec,
    moq: i.moq,
    unit: i.unit,
    moqText: moqLabel(i.moq, i.unit),
    retailPrice: i.retailPrice,
    quantity: i.quantity,
    unitPrice: i.unitPrice,
    lineTotal: i.lineTotal,
    imageUrl: mediaUrl(i.product?.images[0]?.storageKey),
  }));
}

export async function getQuoteList(buyerId: string) {
  const draft = await prisma.quoteRequest.findFirst({
    where: { buyerId, status: "DRAFT" },
    include: { items: itemInclude },
  });
  return { id: draft?.id ?? null, items: draft ? mapItems(draft.items) : [] };
}

export async function quoteListCount(buyerId: string) {
  return prisma.quoteItem.count({ where: { quoteRequest: { buyerId, status: "DRAFT" } } });
}

async function draftFor(tx: Prisma.TransactionClient, buyerId: string) {
  const existing = await tx.quoteRequest.findFirst({ where: { buyerId, status: "DRAFT" } });
  if (existing) {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM quote_requests WHERE id = ${existing.id} AND status = 'DRAFT' FOR UPDATE`;
    if (locked.length) return existing;
  }
  return tx.quoteRequest.create({ data: { buyerId } });
}

export async function addToQuoteList(buyerId: string, productId: string, quantity: number) {
  const product = await prisma.product.findFirst({
    where: { AND: [wholesaleWhere, { id: productId }] },
    select: {
      id: true,
      name: true,
      summary: true,
      moq: true,
      moqUnit: true,
      catalogPriceFrom: true,
    },
  });
  if (!product) throw new QuoteError("This product is no longer in the wholesale range.");
  const run = () =>
    prisma.$transaction(async (tx) => {
      const draft = await draftFor(tx, buyerId);
      const count = await tx.quoteItem.count({ where: { quoteRequestId: draft.id } });
      const existing = await tx.quoteItem.findUnique({
        where: { quoteRequestId_productId: { quoteRequestId: draft.id, productId } },
      });
      if (!existing && count >= MAX_LINES)
        throw new QuoteError(`A quote list can have up to ${MAX_LINES} products.`);
      await tx.quoteItem.upsert({
        where: { quoteRequestId_productId: { quoteRequestId: draft.id, productId } },
        update: { quantity },
        create: {
          quoteRequestId: draft.id,
          productId,
          productName: product.name,
          spec: product.summary || null,
          moq: product.moq,
          unit: product.moqUnit,
          retailPrice: product.catalogPriceFrom,
          quantity,
          sortOrder: count,
        },
      });
      await recordAudit(
        {
          actorType: "BUYER",
          actorId: buyerId,
          entity: "quote-list",
          entityId: draft.id,
          action: existing ? "quantity" : "added",
          before: existing ? { productId, quantity: existing.quantity } : undefined,
          after: { productId, product: product.name, quantity },
        },
        tx,
      );
    });
  try {
    await run();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
      await run();
    else throw error;
  }
}

export async function removeFromQuoteList(buyerId: string, productId: string) {
  const item = await prisma.quoteItem.findFirst({
    where: { productId, quoteRequest: { buyerId, status: "DRAFT" } },
  });
  if (!item) return;
  await prisma.$transaction(async (tx) => {
    const removed = await tx.quoteItem.deleteMany({
      where: { id: item.id, quoteRequest: { buyerId, status: "DRAFT" } },
    });
    if (removed.count === 0) return;
    await recordAudit(
      {
        actorType: "BUYER",
        actorId: buyerId,
        entity: "quote-list",
        entityId: item.quoteRequestId,
        action: "removed",
        before: { productId, product: item.productName, quantity: item.quantity },
      },
      tx,
    );
  });
}

export async function submitQuoteRequest(
  buyer: {
    id: string;
    email: string;
    contactName: string;
    businessName: string;
    cityState: string;
    mobile: string;
  },
  input: QuoteSubmitInput,
  origin: string,
) {
  const draft = await prisma.quoteRequest.findFirst({
    where: { buyerId: buyer.id, status: "DRAFT" },
    include: { items: { orderBy: { sortOrder: "asc" } } },
  });
  if (!draft || draft.items.length === 0)
    throw new QuoteError("Your quote list is empty. Add products from the catalogue first.");
  const quantities = new Map(input.lines.map((l) => [l.productId, l.quantity]));
  const files = await verifyOrderFiles(input.files);
  const available = new Set(
    (
      await prisma.product.findMany({
        where: {
          AND: [
            wholesaleWhere,
            { id: { in: draft.items.map((i) => i.productId!).filter(Boolean) } },
          ],
        },
        select: { id: true },
      })
    ).map((p) => p.id),
  );
  const gone = draft.items.filter((i) => !i.productId || !available.has(i.productId));
  if (gone.length)
    throw new QuoteError(
      `${gone.map((i) => i.productName).join(", ")} ${gone.length === 1 ? "is" : "are"} no longer in the wholesale range. Remove ${gone.length === 1 ? "it" : "them"} and send again.`,
    );
  const products = await prisma.product.findMany({
    where: { id: { in: draft.items.map((i) => i.productId!).filter(Boolean) } },
    select: {
      id: true,
      name: true,
      summary: true,
      moq: true,
      moqUnit: true,
      catalogPriceFrom: true,
    },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  const now = new Date();

  const quote = await prisma.$transaction(async (tx) => {
    const claimed = await tx.quoteRequest.updateMany({
      where: { id: draft.id, status: "DRAFT" },
      data: { status: "NEW" },
    });
    if (claimed.count === 0) throw new QuoteError("This quote request was already sent.");
    const quoteNo = await nextNumber(tx, "quote");
    for (const item of draft.items) {
      const product = item.productId ? byId.get(item.productId) : undefined;
      await tx.quoteItem.update({
        where: { id: item.id },
        data: {
          quantity: quantities.get(item.productId ?? "") ?? item.quantity,
          ...(product
            ? {
                productName: product.name,
                spec: product.summary || null,
                moq: product.moq,
                unit: product.moqUnit,
                retailPrice: product.catalogPriceFrom,
              }
            : {}),
        },
      });
    }
    const updated = await tx.quoteRequest.update({
      where: { id: draft.id },
      data: {
        quoteNo,
        status: "NEW",
        sentAt: now,
        buyerNote: input.note,
        deliveryLocation: input.deliveryLocation,
        requiredBy: input.requiredBy,
        replyChannel: input.replyChannel,
      },
      include: { items: { orderBy: { sortOrder: "asc" } } },
    });
    if (files.length)
      await tx.attachment.createMany({
        data: files.map((f) => ({
          ...f,
          quoteRequestId: draft.id,
          uploadedByType: "BUYER" as const,
          uploadedById: buyer.id,
          visibleToEmployee: false,
        })),
      });
    await recordAudit(
      {
        actorType: "BUYER",
        actorId: buyer.id,
        entity: "quote",
        entityId: draft.id,
        action: "sent",
        after: {
          quoteNo,
          lines: updated.items.map((i) => ({ product: i.productName, quantity: i.quantity })),
          note: input.note,
          files: files.map((f) => f.fileName),
        },
      },
      tx,
    );
    return updated;
  });

  const lines = quote.items.map((i) => ({
    label: i.productName,
    quantity: `${i.quantity} ${i.unit ?? ""}`.trim(),
  }));
  await afterCommit("quote request emails", async () => {
    const related = { type: "quote", id: quote.id };
    await Promise.all([
      sendEmail({
        to: await adminNotifyEmails(),
        email: quoteRequestToVk({
          quoteNo: quote.quoteNo!,
          businessName: buyer.businessName,
          contactName: buyer.contactName,
          mobile: buyer.mobile,
          cityState: buyer.cityState,
          note: quote.buyerNote,
          lines,
          adminUrl: `${origin}/admin/quotes/${quote.quoteNo}`,
        }),
        template: "quote-request-to-vk",
        related,
      }),
      sendEmail({
        to: buyer.email,
        email: quoteRequestCopy({
          quoteNo: quote.quoteNo!,
          contactName: buyer.contactName,
          lines,
          quotesUrl: `${origin}/wholesale/quotes?no=${quote.quoteNo}`,
        }),
        template: "quote-request-copy",
        related,
      }),
    ]);
  });
  return quote.quoteNo!;
}

const quoteDetailInclude = {
  items: itemInclude,
  attachments: { orderBy: { createdAt: "asc" } },
  order: { select: { orderNo: true } },
} satisfies Prisma.QuoteRequestInclude;

export async function listMyQuotes(buyerId: string) {
  const rows = await prisma.quoteRequest.findMany({
    where: { buyerId, status: { not: "DRAFT" } },
    orderBy: { sentAt: "desc" },
    include: { items: { orderBy: { sortOrder: "asc" }, select: { productName: true } } },
    take: 100,
  });
  return rows.map((q) => ({
    id: q.id,
    quoteNo: q.quoteNo!,
    status: q.status,
    sentAt: q.sentAt ?? q.createdAt,
    summary: quoteSummary(q.items.map((i) => i.productName)),
  }));
}

export async function getMyQuote(buyerId: string, quoteNo: string) {
  const quote = await prisma.quoteRequest.findFirst({
    where: { buyerId, quoteNo, status: { not: "DRAFT" } },
    omit: { priceDraft: true },
    include: quoteDetailInclude,
  });
  return quote ? { ...quote, items: mapItems(quote.items) } : null;
}

export type QuoteListFilters = {
  q?: string;
  status?: Exclude<QuoteStatus, "DRAFT">;
  range?: "30d" | "week";
};

function rangeStart(range?: QuoteListFilters["range"]) {
  if (!range) return undefined;
  const now = new Date();
  if (range === "30d") return new Date(now.getTime() - 30 * 86_400_000);
  const day = (now.getDay() + 6) % 7;
  const start = new Date(now.getTime() - day * 86_400_000);
  start.setHours(0, 0, 0, 0);
  return start;
}

export async function listQuotes(
  { q, status, range }: QuoteListFilters,
  scope: "list" | "export" = "list",
) {
  const since = rangeStart(range);
  const base: Prisma.QuoteRequestWhereInput = {
    status: { not: "DRAFT" },
    ...(since ? { sentAt: { gte: since } } : {}),
    ...(q
      ? {
          OR: [
            { quoteNo: { contains: q.toUpperCase() } },
            { buyer: { businessName: { contains: q, mode: "insensitive" } } },
            { buyer: { contactName: { contains: q, mode: "insensitive" } } },
            { buyer: { mobile: { contains: q.replace(/\D/g, "") || q } } },
            { items: { some: { productName: { contains: q, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };
  const [rows, grouped, newTotal] = await Promise.all([
    prisma.quoteRequest.findMany({
      where: { AND: [base, status ? { status } : {}] },
      orderBy: { sentAt: "desc" },
      include: {
        buyer: { select: { businessName: true, cityState: true } },
        items: { orderBy: { sortOrder: "asc" }, select: { productName: true, quantity: true } },
      },
      take: scope === "list" ? 200 : undefined,
    }),
    prisma.quoteRequest.groupBy({ by: ["status"], where: base, _count: true }),
    countNewQuotes(),
  ]);
  const byStatus = Object.fromEntries(grouped.map((g) => [g.status, g._count])) as Partial<
    Record<QuoteStatus, number>
  >;
  return {
    rows: rows.map((r) => ({
      id: r.id,
      quoteNo: r.quoteNo!,
      status: r.status,
      sentAt: r.sentAt ?? r.createdAt,
      businessName: r.buyer.businessName,
      city: r.buyer.cityState.split(",")[0]?.trim() ?? r.buyer.cityState,
      products:
        r.items.length <= 2
          ? r.items.map((i) => `${i.productName} × ${i.quantity}`).join(", ")
          : `${r.items.length} products`,
    })),
    byStatus,
    newTotal,
  };
}

export function countNewQuotes() {
  return prisma.quoteRequest.count({ where: { status: "NEW" } });
}

export async function getQuote(quoteNo: string, view: "published" | "editor" = "published") {
  const quote = await prisma.quoteRequest.findFirst({
    where: { quoteNo, status: { not: "DRAFT" } },
    include: {
      ...quoteDetailInclude,
      buyer: true,
      quotedBy: { select: { name: true } },
    },
  });
  if (!quote) return null;
  const past = await prisma.quoteRequest.findMany({
    where: { buyerId: quote.buyerId, status: { not: "DRAFT" }, id: { not: quote.id } },
    orderBy: { sentAt: "desc" },
    select: { quoteNo: true, status: true, sentAt: true, createdAt: true },
    take: 8,
  });
  const draft = view === "editor" && !quote.order && quote.priceDraft
    ? quotePricesSchema.parse(quote.priceDraft)
    : null;
  const draftPrices = new Map(draft?.prices.map((p) => [p.itemId, p.unitPrice]));
  const items = mapItems(quote.items).map((item) => {
    if (!draftPrices.has(item.id)) return item;
    const unitPrice = draftPrices.get(item.id) ?? null;
    return { ...item, unitPrice, lineTotal: unitPrice == null ? null : unitPrice * item.quantity };
  });
  return {
    ...quote,
    ...(draft && { adminNote: draft.note, validUntil: draft.validUntil, sendVia: draft.sendVia }),
    items,
    past,
  };
}

export async function saveQuotePrices(
  quoteNo: string,
  input: QuotePricesInput,
  actorId: string,
  send: boolean,
  origin: string,
) {
  const quote = await prisma.quoteRequest.findFirst({
    where: { quoteNo, status: { not: "DRAFT" } },
    include: { items: true, buyer: true, order: { select: { orderNo: true } } },
  });
  if (!quote) throw new QuoteError("This quote no longer exists.");
  if (quote.order)
    throw new QuoteError(
      `This quote is already order ${quote.order.orderNo}. Change prices on the order.`,
    );
  const prices = new Map(input.prices.map((p) => [p.itemId, p.unitPrice]));
  const priced = quote.items.map((i) => {
    const unitPrice = prices.has(i.id) ? prices.get(i.id)! : i.unitPrice;
    return { ...i, unitPrice, lineTotal: unitPrice == null ? null : unitPrice * i.quantity };
  });
  if (send && priced.some((i) => i.unitPrice == null))
    throw new QuoteError("Enter a unit price for every product before sending.");
  if (send && !input.validUntil) throw new QuoteError("Choose how long the prices are valid.");
  if (
    send &&
    input.validUntil &&
    input.validUntil < new Date(new Date().toISOString().slice(0, 10))
  )
    throw new QuoteError("“Valid until” is in the past. Choose today or a later date.");
  if (priced.some((i) => (i.lineTotal ?? 0) > MAX_AMOUNT))
    throw new QuoteError("One line total is too large. Check the unit price and quantity.");
  const total = priced.every((i) => i.lineTotal != null)
    ? priced.reduce((n, i) => n + i.lineTotal!, 0)
    : null;
  if (total != null && total > MAX_AMOUNT)
    throw new QuoteError("The quote total is too large. Split it into separate quotes.");
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    const revising = !send && quote.pricesSentAt !== null;
    const updated = await tx.quoteRequest.updateMany({
      where: { id: quote.id, updatedAt: quote.updatedAt, order: null },
      data: revising
        ? {
            priceDraft: {
              prices: priced.map((i) => ({ itemId: i.id, unitPrice: i.unitPrice })),
              note: input.note ?? "",
              validUntil: input.validUntil?.toISOString().slice(0, 10) ?? "",
              sendVia: input.sendVia,
            },
          }
        : {
            priceDraft: Prisma.DbNull,
            adminNote: input.note,
            validUntil: input.validUntil,
            sendVia: input.sendVia,
            total,
            ...(send && {
              status: quote.status === "NEW" ? "QUOTED" : quote.status,
              quotedAt: now,
              pricesSentAt: now,
              quotedById: actorId,
            }),
          },
    });
    if (!updated.count) throw new QuoteError("The quote changed. Reload it before saving.");
    if (!revising) {
      for (const item of priced)
        await tx.quoteItem.update({
          where: { id: item.id },
          data: { unitPrice: item.unitPrice, lineTotal: item.lineTotal },
        });
    }
    await recordAudit(
      {
        actorType: "STAFF",
        actorId,
        entity: "quote",
        entityId: quote.id,
        action: send ? "quote-sent" : "prices-saved",
        before: {
          status: quote.status,
          total: quote.total,
          prices: quote.items.map((i) => ({ item: i.productName, unitPrice: i.unitPrice })),
        },
        after: {
          status: send && quote.status === "NEW" ? "QUOTED" : quote.status,
          total,
          prices: priced.map((i) => ({ item: i.productName, unitPrice: i.unitPrice })),
          note: input.note,
          validUntil: input.validUntil?.toISOString().slice(0, 10) ?? null,
        },
      },
      tx,
    );
  });

  if (send)
    await afterCommit("quote sent email", () =>
      sendEmail({
        to: quote.buyer.email,
        email: quoteSentToBuyer({
          quoteNo,
          contactName: quote.buyer.contactName,
          total: total == null ? "—" : formatRupeesExact(total),
          note: input.note,
          validUntil: input.validUntil,
          quotesUrl: `${origin}/wholesale/quotes?no=${quoteNo}`,
        }),
        template: "quote-sent",
        related: { type: "quote", id: quote.id },
      }),
    );
  return { email: quote.buyer.email };
}

export async function setQuoteStatus(
  quoteNo: string,
  status: Exclude<QuoteStatus, "DRAFT">,
  actorId: string,
) {
  const quote = await prisma.quoteRequest.findFirst({
    where: { quoteNo, status: { not: "DRAFT" } },
    include: { order: { select: { orderNo: true } } },
  });
  if (!quote) throw new QuoteError("This quote no longer exists.");
  if (quote.status === status) return;
  if (quote.order)
    throw new QuoteError(
      `This quote is already order ${quote.order.orderNo}; its status can't change.`,
    );
  if ((status === "QUOTED" || status === "WON") && !quote.pricesSentAt)
    throw new QuoteError("Send the quote with prices first, then mark it Quoted or Won.");
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.quoteRequest.update({
      where: { id: quote.id },
      data: {
        status,
        wonAt: status === "WON" ? now : quote.wonAt,
        closedAt: status === "CLOSED" ? now : quote.closedAt,
        quotedAt: status === "QUOTED" ? (quote.quotedAt ?? now) : quote.quotedAt,
      },
    });
    await recordAudit(
      {
        actorType: "STAFF",
        actorId,
        entity: "quote",
        entityId: quote.id,
        action: "status",
        before: { status: quote.status },
        after: { status },
      },
      tx,
    );
  });
}

export async function convertQuoteToOrder(quoteNo: string, actor: { id: string; name: string }) {
  const quote = await prisma.quoteRequest.findFirst({
    where: { quoteNo },
    include: { items: { orderBy: { sortOrder: "asc" } }, buyer: true, order: true },
  });
  if (!quote) throw new QuoteError("This quote no longer exists.");
  if (quote.order) return quote.order.orderNo;
  if (quote.status !== "WON") throw new QuoteError("Mark the quote as Won before converting it.");
  if (quote.items.some((i) => i.unitPrice == null))
    throw new QuoteError("Every product needs a price before the quote becomes an order.");
  const total = quote.items.reduce((n, i) => n + (i.lineTotal ?? 0), 0);
  const staffActor = { type: "STAFF" as const, id: actor.id, name: actor.name };

  try {
    return await prisma.$transaction(async (tx) => {
      const claimed = await tx.quoteRequest.updateMany({
        where: { id: quote.id, status: "WON", updatedAt: quote.updatedAt, order: null },
        data: { updatedAt: new Date() },
      });
      if (!claimed.count) {
        const existing = await tx.order.findUnique({ where: { quoteRequestId: quote.id } });
        if (existing) return existing.orderNo;
        throw new QuoteError("The quote changed. Reload it before converting.");
      }
      const orderNo = await nextNumber(tx, "wholesaleOrder");
      const customer = await upsertCustomer(
        tx,
        {
          name: quote.buyer.contactName,
          phone: quote.buyer.mobile,
          email: quote.buyer.email,
          city: quote.buyer.cityState.split(",")[0]?.trim() ?? null,
          pin: null,
        },
        false,
      );
      const order = await tx.order.create({
        data: {
          orderNo,
          kind: "WHOLESALE",
          source: "QUOTE",
          title:
            `${quote.buyer.businessName} — ${quoteSummary(quote.items.map((i) => i.productName))}`.slice(
              0,
              160,
            ),
          customerId: customer.id,
          contactName: quote.buyer.contactName,
          contactPhone: quote.buyer.mobile,
          contactEmail: quote.buyer.email,
          buyerId: quote.buyerId,
          quoteRequestId: quote.id,
          status: "CONFIRMED",
          addressLine: quote.deliveryLocation,
          city: quote.buyer.cityState.split(",")[0]?.trim() ?? null,
          gstin: quote.buyer.gstin,
          neededBy: quote.requiredBy,
          quotedPrice: total,
          subtotal: total,
          total,
          createdById: actor.id,
          items: {
            create: quote.items.map((i, n) => ({
              category: "WHOLESALE" as const,
              productId: i.productId,
              productName: i.productName,
              quantity: i.quantity,
              unitPrice: i.unitPrice,
              lineTotal: i.lineTotal,
              sizeText:
                [i.spec, i.unit ? `${i.quantity} ${i.unit}` : null].filter(Boolean).join(" · ") ||
                null,
              sortOrder: n,
            })),
          },
        },
      });
      await tx.trackingLink.create({ data: { orderId: order.id, token: newTrackingToken() } });
      await tx.orderEvent.create({
        data: eventData(
          order.id,
          "CREATED",
          `Created from quote ${quoteNo} by ${actor.name}`,
          staffActor,
          {
            toStatus: "CONFIRMED",
          },
        ),
      });
      await recordAudit(
        {
          actorType: "STAFF",
          actorId: actor.id,
          entity: "quote",
          entityId: quote.id,
          action: "converted",
          after: { orderNo, total },
        },
        tx,
      );
      return orderNo;
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const existing = await prisma.order.findFirst({ where: { quoteRequestId: quote.id } });
      if (existing) return existing.orderNo;
    }
    if (error instanceof OrderActionError) throw new QuoteError(error.message);
    throw error;
  }
}
