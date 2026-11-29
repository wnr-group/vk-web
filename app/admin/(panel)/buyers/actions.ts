"use server";

import { revalidatePath } from "next/cache";
import { NotAuthorisedError, requireAdmin } from "@/lib/auth/staff";
import { siteOrigin } from "@/lib/security/request";
import { BuyerActionError, setBuyerStatus } from "@/lib/services/buyers";
import { buyerStatusChangeSchema } from "@/lib/validation/wholesale";

export async function setBuyerStatusAction(id: string, status: string) {
  const parsed = buyerStatusChangeSchema.safeParse(status);
  if (!parsed.success) return { ok: false as const, message: "Choose a status." };
  try {
    const admin = await requireAdmin();
    await setBuyerStatus(id, parsed.data, admin.id, await siteOrigin());
  } catch (error) {
    if (error instanceof NotAuthorisedError || error instanceof BuyerActionError)
      return { ok: false as const, message: error.message };
    throw error;
  }
  revalidatePath("/admin/buyers");
  revalidatePath("/admin", "layout");
  return { ok: true as const };
}
