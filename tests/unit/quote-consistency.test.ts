import { beforeEach, expect, it, vi } from "vitest";
import { getQuote, listQuotes, saveQuotePrices } from "@/lib/services/quotes";

const db = vi.hoisted(() => ({
  quoteRequest: { findFirst: vi.fn(), findMany: vi.fn(), updateMany: vi.fn(), groupBy: vi.fn(), count: vi.fn() },
  quoteItem: { update: vi.fn() },
  $transaction: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: db }));
vi.mock("@/lib/services/audit", () => ({ recordAudit: vi.fn() }));
vi.mock("@/lib/services/mailer", () => ({ sendEmail: vi.fn() }));

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation((run) => run(db));
  db.quoteRequest.findMany.mockResolvedValue([]);
  db.quoteRequest.groupBy.mockResolvedValue([]);
  db.quoteRequest.updateMany.mockResolvedValue({ count: 1 });
});

it("keeps a revision private until it is sent, including on the printable quote", async () => {
  const itemId = "quoteitem123";
  const quote = {
    id: "quote123", status: "QUOTED", updatedAt: new Date(), pricesSentAt: new Date(),
    buyer: { email: "buyer@example.com", contactName: "Buyer" }, adminNote: "Published",
    items: [{ id: itemId, quantity: 2, productName: "Panel", unitPrice: 100, lineTotal: 200 }],
  };
  const input = {
    prices: [{ itemId, unitPrice: 150 }], note: "Revision", sendVia: "EMAIL" as const,
    validUntil: new Date("2099-01-01T00:00:00Z"),
  };
  db.quoteRequest.findFirst.mockResolvedValue(quote);
  await saveQuotePrices("QR-1", input, "staff", false, "");
  const { data } = db.quoteRequest.updateMany.mock.calls[0][0];
  expect(Object.keys(data)).toEqual(["priceDraft"]);
  expect(db.quoteItem.update).not.toHaveBeenCalled();
  db.quoteRequest.findFirst.mockResolvedValue({ ...quote, ...data });
  expect(await getQuote("QR-1", "editor")).toMatchObject({
    adminNote: "Revision", items: [{ unitPrice: 150, lineTotal: 300 }],
  });
  expect(await getQuote("QR-1")).toMatchObject({
    adminNote: "Published", items: [{ unitPrice: 100, lineTotal: 200 }],
  });
  await saveQuotePrices("QR-1", input, "staff", true, "");
  expect(db.quoteRequest.updateMany.mock.lastCall?.[0].data).toMatchObject({ total: 300, adminNote: "Revision" });
  expect(db.quoteItem.update.mock.lastCall?.[0].data).toEqual({ unitPrice: 150, lineTotal: 300 });
});

it("exports every matching quote while keeping the admin list bounded", async () => {
  const matches = Array.from({ length: 205 }, (_, i) => ({
    quoteNo: String(i), buyer: { businessName: "Business", cityState: "Chennai" }, items: [],
  }));
  db.quoteRequest.findMany.mockImplementation(({ take }) => matches.slice(0, take));
  const filters = { status: "WON" as const };
  expect((await listQuotes(filters)).rows).toHaveLength(200);
  expect((await listQuotes(filters, "export")).rows).toHaveLength(205);
  const [list, exported] = db.quoteRequest.findMany.mock.calls;
  expect(exported[0].where).toEqual(list[0].where);
});
