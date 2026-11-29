"use server";

import { revalidatePath } from "next/cache";
import { getCurrentStaff } from "@/lib/auth/staff";
import { failure, success, text, type FormState } from "@/lib/forms";
import { siteOrigin } from "@/lib/security/request";
import { OrderFileError } from "@/lib/services/order-files";
import { OrderActionError } from "@/lib/services/order-shared";
import { saveWorkUpdate } from "@/lib/services/work";
import { WORK_STATUS_LABELS } from "@/lib/work";
import { workUpdateSchema } from "@/lib/validation/work";

export async function saveWorkUpdateAction(
  workId: string,
  _prev: FormState<{ status: string }>,
  form: FormData,
): Promise<FormState<{ status: string }>> {
  const staff = await getCurrentStaff();
  if (!staff || staff.mustChangePassword) return failure("Please log in again.");
  const parsed = workUpdateSchema.safeParse({
    status: text(form, "status"),
    note: text(form, "note"),
    files: text(form, "files"),
  });
  if (!parsed.success)
    return failure(parsed.error.issues[0]?.message ?? "Please check your update.", {
      values: { note: text(form, "note") },
    });
  try {
    const { status } = await saveWorkUpdate(workId, staff, parsed.data, await siteOrigin());
    revalidatePath("/work");
    revalidatePath(`/work/${workId}`);
    revalidatePath("/admin/works");
    return success(
      { status: WORK_STATUS_LABELS[status] },
      status === "COMPLETED" ? "Admin has been notified." : "Admin can see it now.",
    );
  } catch (error) {
    if (error instanceof OrderActionError || error instanceof OrderFileError)
      return failure(error.message, { values: { note: text(form, "note") } });
    throw error;
  }
}
