import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hmacHex } from "@/lib/payments/signature";
import { activeProvider } from "@/lib/payments/provider";
import { POST } from "@/app/api/webhooks/razorpay/route";
import { markRefunded, recordCheckoutReturn } from "@/lib/services/shop";

const db = vi.hoisted(() => ({
  payment: { findUnique: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
  $transaction: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: db }));
vi.mock("@/lib/security/request", () => ({ siteOrigin: () => "https://store.example" }));

const payment = {
  id: "local_payment", orderId: "local_order", provider: "RAZORPAY",
  providerOrderId: "order_gateway", amount: 12000, status: "CREATED",
};
const entity = {
  id: "pay_gateway", order_id: payment.providerOrderId,
  amount: payment.amount, currency: "INR", status: "captured",
};

async function deliver(event: string, secret: string, overrides = {}) {
  const body = JSON.stringify({ event, payload: { payment: { entity: { ...entity, ...overrides } } } });
  return POST(new Request("https://store.example/api/webhooks/razorpay", {
    method: "POST", body, headers: { "x-razorpay-signature": hmacHex(secret, body) },
  }));
}

describe("Razorpay settlement", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("RAZORPAY_KEY_ID", "test-id");
    vi.stubEnv("RAZORPAY_KEY_SECRET", "api-secret");
    vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "gateway-secret");
    vi.stubEnv("PAYMENTS_SIMULATOR", "true");
    vi.stubEnv("PAYMENTS_SIMULATOR_SECRET", "sim-secret");
    db.payment.findUnique.mockResolvedValue(payment);
  });
  afterEach(() => vi.unstubAllEnvs());

  it("requires webhook configuration before opening Razorpay checkout", () => {
    vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "");
    expect(activeProvider()).toBeNull();
  });

  it("records a signed return only for its own order and leaves settlement pending", async () => {
    const result = { providerOrderId: entity.order_id, paymentId: entity.id,
      signature: hmacHex("api-secret", entity.order_id + "|" + entity.id) };
    await expect(recordCheckoutReturn("different-order", result)).rejects.toThrow("does not match");
    expect(db.payment.updateMany).not.toHaveBeenCalled();
    await recordCheckoutReturn(payment.orderId, result);
    expect(db.payment.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      data: { signature: result.signature, providerPaymentId: entity.id },
    }));
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it.each([{ amount: 1 }, { currency: "USD" }, { status: "authorized" }])(
    "leaves a mismatched capture pending", async (overrides) => {
      expect((await deliver("payment.captured", "gateway-secret", overrides)).status).toBe(422);
      expect(db.$transaction).not.toHaveBeenCalled();
    },
  );

  it("scopes both capture and failure events to the signing provider", async () => {
    const captured = await deliver("payment.captured", "sim-secret");
    expect(await captured.json()).toMatchObject({ known: false });
    expect(db.$transaction).not.toHaveBeenCalled();
    await deliver("payment.failed", "sim-secret");
    expect(db.payment.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { providerOrderId: entity.order_id, provider: "SIMULATOR", status: "CREATED" },
    }));
  });

  it("refunds a late capture without adding released stock a second time", async () => {
    const findItems = vi.fn().mockResolvedValue([]);
    const updateStock = vi.fn();
    const tx = {
      $queryRaw: vi.fn(),
      payment: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      order: { findUniqueOrThrow: vi.fn().mockResolvedValue({ status: "CANCELLED" }), update: vi.fn() },
      orderItem: { findMany: findItems, updateMany: vi.fn() },
      product: { updateMany: updateStock },
      orderEvent: { create: vi.fn() },
      auditLog: { create: vi.fn() },
    };
    db.payment.findFirst.mockResolvedValue({ ...payment, status: "PAID" });
    db.$transaction.mockImplementation((run) => run(tx));
    await markRefunded(payment.orderId, "Late capture refunded", { id: "staff", name: "VK" });
    expect(findItems).toHaveBeenCalledWith(expect.objectContaining({
      where: { orderId: payment.orderId, stockReserved: true, productId: { not: null } },
    }));
    expect(updateStock).not.toHaveBeenCalled();
    expect(tx.order.update).toHaveBeenCalledWith({
      where: { id: payment.orderId }, data: { paymentStatus: "REFUNDED" },
    });
  });

  it("acknowledges a repeated capture without fulfilling the order again", async () => {
    db.payment.findUnique.mockResolvedValue({ ...payment, status: "PAID" });
    const response = await deliver("order.paid", "gateway-secret");
    expect(await response.json()).toMatchObject({ known: true, alreadyPaid: true });
    expect(db.$transaction).not.toHaveBeenCalled();
  });
});
