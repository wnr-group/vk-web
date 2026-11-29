"use server";

import { NotAuthorisedError, requireAdmin } from "@/lib/auth/staff";
import { failure, fieldErrors, success, text, type FormState } from "@/lib/forms";
import { saveLegalPage } from "@/lib/services/pages";
import { LEGAL_PAGES, type LegalSlug } from "@/lib/shop";
import { pageSchema } from "@/lib/validation/shop";

export async function savePageAction(
  slug: LegalSlug,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    const admin = await requireAdmin();
    if (!(slug in LEGAL_PAGES)) return failure("Unknown page.");
    const parsed = pageSchema.safeParse({ title: text(form, "title"), body: text(form, "body") });
    if (!parsed.success)
      return failure("Please check the highlighted fields.", {
        fieldErrors: fieldErrors(parsed.error),
      });
    await saveLegalPage(slug, parsed.data, admin.id);
    return success(undefined, "Saved. The page is live.");
  } catch (error) {
    if (error instanceof NotAuthorisedError) return failure(error.message);
    throw error;
  }
}
