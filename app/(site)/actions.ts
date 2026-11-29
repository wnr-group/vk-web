"use server";

import { redirect } from "next/navigation";
import { checked, echo, failure, fieldErrors, success, text, type FormState } from "@/lib/forms";
import { clientIp, siteOrigin } from "@/lib/security/request";
import { hitRateLimit, RULES } from "@/lib/security/rate-limit";
import { TURNSTILE_FIELD, verifyTurnstile } from "@/lib/security/turnstile";
import { createEnquiry } from "@/lib/services/enquiries";
import { OrderFileError } from "@/lib/services/order-files";
import { submitFreeOrder as createFreeOrder } from "@/lib/services/orders";
import { requestTrackingLink } from "@/lib/services/tracking-links";
import { subscribe } from "@/lib/services/newsletter";
import { enquirySchema, newsletterSchema } from "@/lib/validation/enquiry";
import { FREE_ORDER_FIELDS, freeOrderSchema, resendLinkSchema } from "@/lib/validation/order";

const ENQUIRY_FIELDS = [
  "type",
  "name",
  "phone",
  "email",
  "city",
  "productSlug",
  "productName",
  "quantity",
  "message",
];

export async function submitEnquiry(
  _prev: FormState<{ refNo: string }>,
  form: FormData,
): Promise<FormState<{ refNo: string }>> {
  const values = echo(form, ENQUIRY_FIELDS);
  const ip = await clientIp();
  if (!(await hitRateLimit(RULES.enquiry, ip)).allowed) {
    return failure(
      "Too many enquiries from this connection. Please wait a few minutes, or call / WhatsApp us.",
      { values },
    );
  }
  if (!(await verifyTurnstile(form.get(TURNSTILE_FIELD), ip))) {
    return failure("We couldn't confirm you're not a robot. Please try again.", { values });
  }
  const parsed = enquirySchema.safeParse({
    ...values,
    whatsappOptIn: checked(form, "whatsappOptIn"),
    sourcePage: text(form, "sourcePage"),
  });
  if (!parsed.success)
    return failure("Please check the highlighted fields.", {
      fieldErrors: fieldErrors(parsed.error),
      values,
    });

  try {
    const enquiry = await createEnquiry(parsed.data, await siteOrigin());
    return success({ refNo: enquiry.refNo });
  } catch (error) {
    console.error("submitEnquiry failed", error);
    return failure("Something went wrong while sending. Please try again, or call / WhatsApp us.", {
      values,
    });
  }
}

export async function subscribeNewsletter(_prev: FormState, form: FormData): Promise<FormState> {
  const ip = await clientIp();
  if (!(await hitRateLimit(RULES.newsletter, ip)).allowed)
    return failure("Too many attempts. Please try again later.");
  const parsed = newsletterSchema.safeParse({
    email: text(form, "email"),
    source: text(form, "source") || "footer",
  });
  if (!parsed.success)
    return failure(parsed.error.issues[0]?.message ?? "Enter a valid email address");
  await subscribe(parsed.data.email, parsed.data.source);
  return success(undefined, "Thank you — you're on the list.");
}

export async function submitFreeOrder(_prev: FormState, form: FormData): Promise<FormState> {
  const values = {
    ...echo(form, [...FREE_ORDER_FIELDS]),
    whatsappOptIn: checked(form, "whatsappOptIn") ? "on" : "",
  };
  const ip = await clientIp();
  if (!(await hitRateLimit(RULES.freeOrder, ip)).allowed) {
    return failure(
      "Too many order requests from this connection. Please wait a few minutes, or WhatsApp us.",
      { values },
    );
  }
  if (!(await verifyTurnstile(form.get(TURNSTILE_FIELD), ip))) {
    return failure("We couldn't confirm you're not a robot. Please try again.", { values });
  }
  const parsed = freeOrderSchema.safeParse({
    ...values,
    whatsappOptIn: checked(form, "whatsappOptIn"),
  });
  if (!parsed.success) {
    return failure("Please check the highlighted fields.", {
      fieldErrors: fieldErrors(parsed.error),
      values,
    });
  }

  let token: string;
  try {
    token = (await createFreeOrder(parsed.data, await siteOrigin())).token;
  } catch (error) {
    if (error instanceof OrderFileError)
      return failure(error.message, { fieldErrors: { files: error.message }, values });
    console.error("submitFreeOrder failed", error);
    return failure("Something went wrong while sending. Please try again, or WhatsApp us.", {
      values,
    });
  }
  redirect(`/custom-made/free-order/submitted?o=${encodeURIComponent(token)}`);
}

export async function resendTrackingLink(_prev: FormState, form: FormData): Promise<FormState> {
  const values = echo(form, ["orderNo", "phone"]);
  const ip = await clientIp();
  if (!(await hitRateLimit(RULES.linkResend, ip)).allowed) {
    return failure("Too many attempts. Please try again in an hour, or WhatsApp us.", { values });
  }
  const parsed = resendLinkSchema.safeParse(values);
  if (!parsed.success) {
    return failure("Please check the highlighted fields.", {
      fieldErrors: fieldErrors(parsed.error),
      values,
    });
  }
  if ((await hitRateLimit(RULES.linkResendOrder, parsed.data.orderNo)).allowed) {
    try {
      await requestTrackingLink(parsed.data.orderNo, parsed.data.phone, await siteOrigin());
    } catch (error) {
      console.error("resendTrackingLink failed", error);
    }
  }
  return success();
}
