"use server";

import type { Prisma } from "@prisma/client";
import { NotAuthorisedError, requireAdmin } from "@/lib/auth/staff";
import { COPY_DEFAULTS, COPY_GROUPS } from "@/lib/copy";
import { failure, success, text, type FormState } from "@/lib/forms";
import { readSetting, saveSetting } from "@/lib/services/admin-content";

export async function saveCopyAction(
  groupId: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    const admin = await requireAdmin();
    const group = COPY_GROUPS.find((g) => g.id === groupId);
    if (!group) return failure("Unknown section.");
    const current = (await readSetting<Record<string, string>>("site.copy")) ?? {};
    const next: Record<string, string> = { ...current };
    for (const field of group.fields) {
      const value = text(form, field.key).slice(0, field.long ? 1200 : 200);
      if (!value || value === COPY_DEFAULTS[field.key]) delete next[field.key];
      else next[field.key] = value;
    }
    await saveSetting("site.copy", next as Prisma.InputJsonValue, admin.id);
    return success(undefined, "Saved — the website is updated.");
  } catch (error) {
    if (error instanceof NotAuthorisedError) return failure(error.message);
    throw error;
  }
}
