import { z } from "zod";
import { simulatorAllowed, webhookSecret } from "@/lib/payments/provider";
import { verifyWebhookSignature } from "@/lib/payments/signature";
import { siteOrigin } from "@/lib/security/request";
import { markPaidFromWebhook, recordPaymentFailure } from "@/lib/services/shop";

const eventSchema = z.object({
  event: z.string(),
  payload: z.object({
    payment: z
      .object({
        entity: z.object({
          id: z.string(),
          order_id: z.string(),
          method: z.string().nullish(),
          error_description: z.string().nullish(),
        }),
      })
      .optional(),
  }),
});

function signatureValid(raw: string, signature: string) {
  const secrets = [
    webhookSecret("RAZORPAY"),
    simulatorAllowed() ? webhookSecret("SIMULATOR") : null,
  ].filter((s): s is string => !!s);
  return secrets.some((secret) => verifyWebhookSignature(secret, raw, signature));
}

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!signature || !signatureValid(raw, signature))
    return Response.json({ error: "Invalid signature" }, { status: 401 });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }
  const parsed = eventSchema.safeParse(body);
  const payment = parsed.success ? parsed.data.payload.payment?.entity : undefined;
  if (!parsed.success || !payment) return Response.json({ ignored: true });

  if (parsed.data.event === "payment.captured" || parsed.data.event === "order.paid") {
    const result = await markPaidFromWebhook(
      {
        providerOrderId: payment.order_id,
        paymentId: payment.id,
        method: payment.method ?? null,
        raw: JSON.parse(raw),
      },
      await siteOrigin(),
    );
    return Response.json({ ok: true, known: result !== null, alreadyPaid: result?.alreadyPaid });
  }
  if (parsed.data.event === "payment.failed") {
    await recordPaymentFailure(payment.order_id, payment.error_description ?? "Payment failed");
    return Response.json({ ok: true });
  }
  return Response.json({ ignored: true });
}
