import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { simulatorAllowed, webhookSecret, type PaymentProviderName } from "@/lib/payments/provider";
import { verifyWebhookSignature } from "@/lib/payments/signature";
import { siteOrigin } from "@/lib/security/request";
import { OrderActionError } from "@/lib/services/order-shared";
import { markPaidFromWebhook, recordPaymentFailure } from "@/lib/services/shop";

const eventSchema = z.object({
  event: z.string(),
  payload: z.object({
    payment: z
      .object({
        entity: z.object({
          id: z.string(),
          order_id: z.string(),
          amount: z.number().int().optional(),
          currency: z.string().optional(),
          status: z.string().optional(),
          method: z.string().nullish(),
          error_description: z.string().nullish(),
        }),
      })
      .optional(),
  }),
});

function signedProvider(raw: string, signature: string): PaymentProviderName | null {
  const providers: PaymentProviderName[] = ["RAZORPAY"];
  if (simulatorAllowed()) providers.push("SIMULATOR");
  for (const provider of providers) {
    const secret = webhookSecret(provider);
    if (secret && verifyWebhookSignature(secret, raw, signature)) return provider;
  }
  return null;
}

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  const provider = signedProvider(raw, signature);
  if (!provider) return Response.json({ error: "Invalid signature" }, { status: 401 });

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
    if (payment.amount === undefined || !payment.currency || !payment.status)
      return Response.json({ error: "Missing capture details" }, { status: 400 });
    try {
      const result = await markPaidFromWebhook(
        provider,
        {
          providerOrderId: payment.order_id,
          paymentId: payment.id,
          amount: payment.amount,
          currency: payment.currency,
          status: payment.status,
          method: payment.method ?? null,
          raw: body as Prisma.InputJsonValue,
        },
        await siteOrigin(),
      );
      return Response.json({ ok: true, known: result !== null, alreadyPaid: result?.alreadyPaid });
    } catch (error) {
      if (error instanceof OrderActionError)
        return Response.json({ error: error.message }, { status: 422 });
      throw error;
    }
  }
  if (parsed.data.event === "payment.failed") {
    await recordPaymentFailure(
      provider,
      payment.order_id,
      payment.error_description ?? "Payment failed",
    );
    return Response.json({ ok: true });
  }
  return Response.json({ ignored: true });
}
