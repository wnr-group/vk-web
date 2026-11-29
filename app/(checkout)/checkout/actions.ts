"use server";

import { redirect } from "next/navigation";
import { checked, echo, failure, fieldErrors, text, type FormState } from "@/lib/forms";
import { PaymentSetupError, simulatorAllowed } from "@/lib/payments/provider";
import { clientIp, siteOrigin } from "@/lib/security/request";
import { hitRateLimit, RULES } from "@/lib/security/rate-limit";
import { OrderActionError } from "@/lib/services/order-shared";
import {
  failCheckout,
  getCheckoutForPayment,
  markPaid,
  simulatePayment,
  startCheckout,
} from "@/lib/services/shop";
import { cartSchema } from "@/lib/shop";
import { checkoutSchema } from "@/lib/validation/shop";

const FIELDS = [
  "name",
  "phone",
  "email",
  "delivery",
  "address",
  "city",
  "state",
  "pin",
  "gstin",
  "method",
];

export async function checkoutAction(_prev: FormState, form: FormData): Promise<FormState> {
  const values = echo(form, FIELDS);
  if (!(await hitRateLimit(RULES.checkout, await clientIp())).allowed)
    return failure("Too many attempts from this connection. Please wait a few minutes.", {
      values,
    });
  let cart: unknown = [];
  try {
    cart = JSON.parse(text(form, "cart") || "[]");
  } catch {
    cart = [];
  }
  const lines = cartSchema.safeParse(cart);
  if (!lines.success || lines.data.length === 0) return failure("Your cart is empty.", { values });
  const parsed = checkoutSchema.safeParse({
    name: text(form, "name"),
    phone: text(form, "phone"),
    email: text(form, "email"),
    delivery: text(form, "delivery"),
    address: text(form, "address"),
    city: text(form, "city"),
    state: text(form, "state"),
    pin: text(form, "pin"),
    gstin: text(form, "gstin"),
    method: text(form, "method") || "upi",
    terms: checked(form, "terms"),
  });
  if (!parsed.success)
    return failure("Please check the highlighted fields.", {
      fieldErrors: fieldErrors(parsed.error),
      values,
    });
  let token: string;
  try {
    token = (await startCheckout(lines.data, parsed.data)).token;
  } catch (error) {
    if (error instanceof OrderActionError || error instanceof PaymentSetupError)
      return failure(error.message, { values });
    throw error;
  }
  redirect(`/checkout/pay/${token}`);
}

async function payableOrder(token: string) {
  const order = await getCheckoutForPayment(token);
  if (!order || order.paymentStatus !== "PENDING") return null;
  return order;
}

export async function simulateAction(token: string, outcome: "pay" | "fail") {
  if (!simulatorAllowed()) throw new Error("Simulator is disabled");
  const order = await payableOrder(token);
  const payment = order?.payments[0];
  if (order && payment?.provider === "SIMULATOR")
    await simulatePayment(payment.providerOrderId, outcome, await siteOrigin());
  redirect(outcome === "pay" && order ? `/checkout/confirmed?o=${token}` : "/checkout?failed=1");
}

export async function verifyRazorpayAction(
  token: string,
  result: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string },
) {
  const order = await getCheckoutForPayment(token);
  const payment = order?.payments[0];
  if (!order || (payment && payment.providerOrderId !== result.razorpay_order_id))
    return { ok: false as const, message: "This payment does not match the order." };
  try {
    await markPaid(
      {
        providerOrderId: result.razorpay_order_id,
        paymentId: result.razorpay_payment_id,
        signature: result.razorpay_signature,
      },
      await siteOrigin(),
    );
  } catch (error) {
    if (error instanceof OrderActionError) return { ok: false as const, message: error.message };
    throw error;
  }
  return { ok: true as const, href: `/checkout/confirmed?o=${token}` };
}

export async function cancelPaymentAction(token: string) {
  const order = await payableOrder(token);
  if (order) await failCheckout(order.id, "Payment not completed");
  redirect("/checkout?failed=1");
}
