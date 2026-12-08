import { beforeEach, expect, it, vi } from "vitest";
import { cancelOrder, changeOrderStatus, reopenOrder, updateOrderPricing } from "@/lib/services/order-updates";
import { sendEmail } from "@/lib/services/mailer";

const db = vi.hoisted(() => ({
  order: { findUnique: vi.fn() },
  orderEvent: { findFirst: vi.fn(), update: vi.fn() },
  $transaction: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: db }));
vi.mock("@/lib/services/audit", () => ({ recordAudit: vi.fn() }));
vi.mock("@/lib/services/mailer", () => ({ sendEmail: vi.fn() }));

const actor = { type: "STAFF" as const, id: "staff" };
const tx = {
  order: { updateMany: vi.fn() },
  orderItem: { findMany: vi.fn(), updateMany: vi.fn() },
  product: { updateMany: vi.fn() },
  orderEvent: { create: vi.fn() },
  $queryRaw: vi.fn(),
};

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation((run) => run(tx));
  db.order.findUnique.mockResolvedValue({ id: "order", status: "CANCELLED", paymentStatus: "PAID" });
  tx.order.updateMany.mockResolvedValue({ count: 1 });
  tx.orderEvent.create.mockResolvedValue({ id: "event" });
  tx.orderItem.findMany.mockResolvedValue([{ productId: "p", quantity: 2 }]);
});

it.each([true, false])("records cancellation email delivery when the mailer returns %s", async (sent) => {
  db.order.findUnique.mockResolvedValue({
    id: "order", status: "RECEIVED", paymentStatus: "NOT_ONLINE",
    contactEmail: "buyer@example.com", contactName: "Buyer", title: "Table",
    orderNo: "VK-1", trackingLinks: [],
  });
  vi.mocked(sendEmail).mockResolvedValue(sent);
  expect(await cancelOrder("order", "Customer request", true, actor, "")).toEqual({ emailed: sent });
  expect(sendEmail).toHaveBeenCalledOnce();
  expect(tx.orderEvent.create.mock.calls[0][0].data.notifiedCustomer).toBeFalsy();
  if (sent) expect(db.orderEvent.update).toHaveBeenCalledWith({
    where: { id: "event" }, data: { notifiedCustomer: true },
  });
  else expect(db.orderEvent.update).not.toHaveBeenCalled();
});

it("preserves the checkout total when manual pricing is submitted for a paid order", async () => {
  await expect(updateOrderPricing("order", {
    quotedPrice: null, advanceReceived: null, promisedReadyDate: null,
  }, actor)).rejects.toThrow("price is set by checkout");
  expect(db.$transaction).not.toHaveBeenCalled();
});

it("rejects fulfillment of an online order awaiting payment", async () => {
  db.order.findUnique.mockResolvedValue({ status: "RECEIVED", paymentStatus: "PENDING" });
  await expect(changeOrderStatus("order", "SHIPPED", false, actor, "")).rejects.toThrow("payment");
  expect(db.$transaction).not.toHaveBeenCalled();
});

it("rejects reopening a late-paid order when any released item is unavailable", async () => {
  tx.$queryRaw.mockResolvedValue([{ id: "p", stock: 1 }]);
  await expect(reopenOrder("order", actor)).rejects.toThrow("Restock or refund");
  expect(tx.product.updateMany).not.toHaveBeenCalled();
  expect(tx.orderEvent.create).not.toHaveBeenCalled();
});

it("reserves released stock within the reopen transaction", async () => {
  tx.$queryRaw.mockResolvedValue([{ id: "p", stock: 2 }]);
  await reopenOrder("order", actor);
  expect(tx.order.updateMany.mock.calls[0][0].where).toEqual({
    id: "order", status: "CANCELLED", paymentStatus: "PAID",
  });
  expect(tx.orderItem.findMany.mock.calls[0][0].where.stockReserved).toBe(false);
  expect(tx.product.updateMany.mock.calls[0][0].data).toEqual({ stock: { decrement: 2 } });
  expect(tx.orderItem.updateMany.mock.calls[0][0].data.stockReserved).toBe(true);
  expect(tx.orderEvent.create).toHaveBeenCalledOnce();
});

it("prevents shipment of an order refunded before dispatch", async () => {
  db.order.findUnique.mockResolvedValue({ id: "order", status: "CONFIRMED", paymentStatus: "REFUNDED" });
  await expect(changeOrderStatus("order", "SHIPPED", false, actor, "")).rejects.toThrow("refunded");
  expect(db.$transaction).not.toHaveBeenCalled();
});

it("allows recording delivery after refunding a shipment already in transit", async () => {
  db.order.findUnique.mockResolvedValue({ id: "order", status: "SHIPPED", paymentStatus: "REFUNDED" });
  await changeOrderStatus("order", "DELIVERED", false, actor, "");
  expect(tx.order.updateMany.mock.calls[0][0]).toMatchObject({
    where: { id: "order", status: "SHIPPED", paymentStatus: "REFUNDED" },
    data: { status: "DELIVERED" },
  });
});
