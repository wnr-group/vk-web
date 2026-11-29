"use server";

import { revalidatePath } from "next/cache";
import { NotAuthorisedError, requireAdmin } from "@/lib/auth/staff";
import { failure, fieldErrors, success, text, type FormState } from "@/lib/forms";
import { updateEnquiry } from "@/lib/services/enquiries";
import { enquiryUpdateSchema } from "@/lib/validation/enquiry";

export async function saveEnquiry(
  enquiryId: string,
  refNo: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    const admin = await requireAdmin();
    const parsed = enquiryUpdateSchema.safeParse({
      status: text(form, "status"),
      adminNote: text(form, "adminNote"),
    });
    if (!parsed.success)
      return failure("Please check the highlighted fields.", {
        fieldErrors: fieldErrors(parsed.error),
      });
    await updateEnquiry(enquiryId, parsed.data, admin.id);
    revalidatePath(`/admin/enquiries/${refNo}`);
    revalidatePath("/admin/quotes");
    return success(undefined, "Saved.");
  } catch (error) {
    if (error instanceof NotAuthorisedError) return failure(error.message);
    throw error;
  }
}
