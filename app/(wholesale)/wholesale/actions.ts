"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { BuyerNotAuthorisedError, requireBuyer } from "@/lib/auth/buyer";
import { echo, failure, fieldErrors, text, type FormState } from "@/lib/forms";
import { siteOrigin } from "@/lib/security/request";
import { OrderFileError } from "@/lib/services/order-files";
import {
  addToQuoteList,
  QuoteError,
  removeFromQuoteList,
  submitQuoteRequest,
} from "@/lib/services/quotes";
import { quoteLineSchema, quoteSubmitSchema } from "@/lib/validation/wholesale";

type Result = { ok: true } | { ok: false; message: string };

async function guard(run: () => Promise<void>): Promise<Result> {
  try {
    await run();
  } catch (error) {
    if (error instanceof BuyerNotAuthorisedError || error instanceof QuoteError)
      return { ok: false, message: error.message };
    throw error;
  }
  revalidatePath("/wholesale", "layout");
  return { ok: true };
}

export async function addToQuoteListAction(productId: string, quantity: string): Promise<Result> {
  const parsed = quoteLineSchema.safeParse({ productId, quantity });
  if (!parsed.success)
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Enter a quantity" };
  return guard(async () => {
    const buyer = await requireBuyer();
    await addToQuoteList(buyer.id, parsed.data.productId, parsed.data.quantity);
  });
}

export async function removeFromQuoteListAction(productId: string): Promise<Result> {
  return guard(async () => {
    const buyer = await requireBuyer();
    await removeFromQuoteList(buyer.id, productId);
  });
}

const FIELDS = ["note", "deliveryLocation", "requiredBy", "replyChannel"];

export async function submitQuoteAction(_prev: FormState, form: FormData): Promise<FormState> {
  const values = echo(form, FIELDS);
  const lines = form.getAll("productId").map((id, i) => ({
    productId: String(id),
    quantity: String(form.getAll("quantity")[i] ?? ""),
  }));
  const parsed = quoteSubmitSchema.safeParse({
    ...values,
    lines,
    files: text(form, "files"),
  });
  if (!parsed.success)
    return failure("Please check the highlighted fields.", {
      fieldErrors: fieldErrors(parsed.error),
      values,
    });
  let quoteNo: string;
  try {
    const buyer = await requireBuyer();
    quoteNo = await submitQuoteRequest(buyer, parsed.data, await siteOrigin());
  } catch (error) {
    if (
      error instanceof BuyerNotAuthorisedError ||
      error instanceof QuoteError ||
      error instanceof OrderFileError
    )
      return failure(error.message, { values });
    throw error;
  }
  revalidatePath("/wholesale", "layout");
  redirect(`/wholesale/quote/sent?no=${quoteNo}`);
}
