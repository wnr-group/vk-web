"use server";

import { revalidatePath } from "next/cache";
import { NotAuthorisedError, requireAdmin } from "@/lib/auth/staff";
import { recordAudit } from "@/lib/services/audit";
import { resendNotification } from "@/lib/services/mailer";

export async function resendNotificationAction(id: string) {
  try {
    const admin = await requireAdmin();
    const result = await resendNotification(id);
    if (result.ok)
      await recordAudit({
        actorType: "STAFF",
        actorId: admin.id,
        entity: "notification",
        entityId: id,
        action: "resent",
      });
    revalidatePath("/admin/notifications");
    return result;
  } catch (error) {
    if (error instanceof NotAuthorisedError) return { ok: false as const, message: error.message };
    throw error;
  }
}
