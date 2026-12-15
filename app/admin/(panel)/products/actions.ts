"use server";

import { redirect } from "next/navigation";
import { NotAuthorisedError, requireAdmin } from "@/lib/auth/staff";
import { checked, failure, fieldErrors, success, text, type FormState } from "@/lib/forms";
import {
  saveProduct,
  setProductArchived,
  setProductStatus,
  InvalidVideoError,
  SlugTakenError,
  StockChangedError,
} from "@/lib/services/admin-catalog";
import { productSchema } from "@/lib/validation/product";

function json<T>(form: FormData, key: string, fallback: T): T {
  try {
    return JSON.parse(text(form, key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}

export async function saveProductAction(
  id: string | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  let savedId: string;
  try {
    const admin = await requireAdmin();
    const parsed = productSchema.safeParse({
      name: text(form, "name"),
      slug: text(form, "slug"),
      categoryId: text(form, "categoryId"),
      sku: text(form, "sku"),
      summary: text(form, "summary"),
      description: text(form, "description"),
      specs: json(form, "specs", []),
      images: json(form, "images", []),
      videoKey: text(form, "videoKey"),
      tagIds: form.getAll("tagIds").filter((v): v is string => typeof v === "string"),
      filterValues: form.getAll("filterValues").filter((v): v is string => typeof v === "string"),
      status: text(form, "status") || "PUBLISHED",
      isFeatured: checked(form, "isFeatured"),
      inCatalogue: checked(form, "inCatalogue"),
      inWholesale: checked(form, "inWholesale"),
      inFurnished: checked(form, "inFurnished"),
      inSemiFurnished: checked(form, "inSemiFurnished"),
      catalogPriceFrom: text(form, "catalogPriceFrom"),
      catalogPriceUnit: text(form, "catalogPriceUnit"),
      catalogPriceIsFrom: checked(form, "catalogPriceIsFrom"),
      moq: text(form, "moq"),
      moqUnit: text(form, "moqUnit"),
      furnishedPriceMode: text(form, "furnishedPriceMode") || null,
      furnishedPrice: text(form, "furnishedPrice"),
      stock: text(form, "stock"),
      shippingNote: text(form, "shippingNote"),
      dispatchDays: text(form, "dispatchDays"),
      semiBasePrice: text(form, "semiBasePrice"),
      semiPolishPrice: text(form, "semiPolishPrice"),
      semiPolishExtraDays: text(form, "semiPolishExtraDays"),
      hsnCode: text(form, "hsnCode"),
      gstRatePct: text(form, "gstRatePct"),
      weightKg: text(form, "weightKg"),
    });
    if (!parsed.success)
      return failure("Please fix the highlighted fields.", {
        fieldErrors: fieldErrors(parsed.error),
      });
    const was = text(form, "stockWas");
    const stockWas = /^\d+$/.test(was) ? Number(was) : null;
    const product = await saveProduct(id, parsed.data, admin.id, stockWas);
    savedId = product.id;
  } catch (error) {
    if (error instanceof NotAuthorisedError) return failure(error.message);
    if (error instanceof SlugTakenError)
      return failure(error.message, { fieldErrors: { slug: error.message } });
    if (error instanceof InvalidVideoError)
      return failure(error.message, { fieldErrors: { videoKey: error.message } });
    if (error instanceof StockChangedError)
      return failure(error.message, { fieldErrors: { stock: error.message } });
    throw error;
  }
  if (!id) redirect(`/admin/products/${savedId}?created=1`);
  return success(undefined, "Saved — the website is updated.");
}

export async function archiveProductAction(id: string, archived: boolean) {
  const admin = await requireAdmin();
  await setProductArchived(id, archived, admin.id);
  redirect(archived ? "/admin/products?tab=archived" : `/admin/products/${id}`);
}

export async function setProductStatusAction(id: string, status: "PUBLISHED" | "HIDDEN") {
  const admin = await requireAdmin();
  await setProductStatus(id, status, admin.id);
}
