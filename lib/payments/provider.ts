import "server-only";
import { randomBytes } from "node:crypto";

export type PaymentProviderName = "RAZORPAY" | "SIMULATOR";

export class PaymentSetupError extends Error {}

export function activeProvider(): PaymentProviderName | null {
  if (process.env.RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_SECRET) {
    const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET } = process.env;
    return RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET && RAZORPAY_WEBHOOK_SECRET ? "RAZORPAY" : null;
  }
  if (simulatorAllowed()) return "SIMULATOR";
  return null;
}

export function simulatorAllowed() {
  return (
    process.env.PAYMENTS_SIMULATOR === "true" &&
    process.env.VERCEL_ENV !== "production" &&
    Boolean(process.env.PAYMENTS_SIMULATOR_SECRET) &&
    process.env.PAYMENTS_SIMULATOR_SECRET !== process.env.RAZORPAY_WEBHOOK_SECRET
  );
}

export function paymentSecret(provider: PaymentProviderName) {
  if (provider === "RAZORPAY") {
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) throw new PaymentSetupError("Razorpay is not configured.");
    return secret;
  }
  if (!simulatorAllowed()) throw new PaymentSetupError("Test payments are disabled.");
  return process.env.PAYMENTS_SIMULATOR_SECRET!;
}

export function webhookSecret(provider: PaymentProviderName) {
  if (provider === "RAZORPAY") return process.env.RAZORPAY_WEBHOOK_SECRET ?? null;
  return paymentSecret("SIMULATOR");
}

export function publicKeyId() {
  return process.env.RAZORPAY_KEY_ID ?? null;
}

export async function createProviderOrder(
  provider: PaymentProviderName,
  amount: number,
  receipt: string,
) {
  if (provider === "SIMULATOR") return { id: `sim_order_${randomBytes(9).toString("hex")}` };
  const auth = Buffer.from(
    `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`,
  ).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount, currency: "INR", receipt }),
    cache: "no-store",
  });
  if (!res.ok)
    throw new PaymentSetupError(`Razorpay order failed: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as { id?: string };
  if (!data.id) throw new PaymentSetupError("Razorpay returned no order id");
  return { id: data.id };
}

export function simulatedPaymentId() {
  return `sim_pay_${randomBytes(9).toString("hex")}`;
}
