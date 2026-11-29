"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { NotAuthorisedError, requireAdmin } from "@/lib/auth/staff";
import { failure, fieldErrors, success, text, type FormState } from "@/lib/forms";
import { parseRupees } from "@/lib/format";
import { siteOrigin } from "@/lib/security/request";
import {
  convertQuoteToOrder,
  QuoteError,
  saveQuotePrices,
  setQuoteStatus,
} from "@/lib/services/quotes";
import { quotePricesSchema, quoteStatusSchema } from "@/lib/validation/wholesale";

function refresh(quoteNo: string) {
  revalidatePath(`/admin/quotes/${quoteNo}`);
  revalidatePath("/admin/quotes");
  revalidatePath("/admin", "layout");
}

export async function saveQuoteAction(
  quoteNo: string,
  _prev: FormState<{ sent: boolean; email: string }>,
  form: FormData,
): Promise<FormState<{ sent: boolean; email: string }>> {
  const send = text(form, "intent") === "send";
  const errors: Record<string, string> = {};
  const prices = form
    .getAll("itemId")
    .map(String)
    .map((itemId) => {
      const parsed = parseRupees(text(form, `price-${itemId}`));
      if (parsed === "invalid") errors[`price-${itemId}`] = "Enter an amount like 3050";
      return { itemId, unitPrice: parsed === "invalid" ? null : parsed };
    });
  const parsed = quotePricesSchema.safeParse({
    prices,
    note: text(form, "note"),
    validUntil: text(form, "validUntil"),
    sendVia: text(form, "sendVia") || "EMAIL_WHATSAPP",
  });
  if (!parsed.success || Object.keys(errors).length)
    return failure("Please check the highlighted fields.", {
      fieldErrors: { ...errors, ...(parsed.success ? {} : fieldErrors(parsed.error)) },
    });
  try {
    const admin = await requireAdmin();
    const { email } = await saveQuotePrices(
      quoteNo,
      parsed.data,
      admin.id,
      send,
      await siteOrigin(),
    );
    refresh(quoteNo);
    return success(
      { sent: send, email },
      send
        ? `Quote sent to ${email}${parsed.data.sendVia === "EMAIL_WHATSAPP" ? " and WhatsApp" : ""}. The buyer sees it under “My quote requests”.`
        : "Draft saved. The buyer doesn't see prices until you send the quote.",
    );
  } catch (error) {
    if (error instanceof NotAuthorisedError || error instanceof QuoteError)
      return failure(error.message);
    throw error;
  }
}

export async function setQuoteStatusAction(quoteNo: string, status: string) {
  const parsed = quoteStatusSchema.safeParse(status);
  if (!parsed.success) return { ok: false as const, message: "Choose a status." };
  try {
    const admin = await requireAdmin();
    await setQuoteStatus(quoteNo, parsed.data, admin.id);
  } catch (error) {
    if (error instanceof NotAuthorisedError || error instanceof QuoteError)
      return { ok: false as const, message: error.message };
    throw error;
  }
  refresh(quoteNo);
  return { ok: true as const };
}

export async function convertQuoteAction(quoteNo: string) {
  let orderNo: string;
  try {
    const admin = await requireAdmin();
    orderNo = await convertQuoteToOrder(quoteNo, { id: admin.id, name: admin.name });
  } catch (error) {
    if (error instanceof NotAuthorisedError || error instanceof QuoteError)
      return { ok: false as const, message: error.message };
    throw error;
  }
  refresh(quoteNo);
  revalidatePath("/admin/orders");
  redirect(`/admin/orders/${orderNo}#work`);
}
