import { createHmac, timingSafeEqual } from "node:crypto";

export function hmacHex(secret: string, payload: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function safeEqualHex(expected: string, actual: string) {
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(actual, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function verifyPaymentSignature(
  secret: string,
  providerOrderId: string,
  paymentId: string,
  signature: string,
) {
  return safeEqualHex(hmacHex(secret, `${providerOrderId}|${paymentId}`), signature);
}

export function verifyWebhookSignature(secret: string, rawBody: string, signature: string) {
  return safeEqualHex(hmacHex(secret, rawBody), signature);
}
