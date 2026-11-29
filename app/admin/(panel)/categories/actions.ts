"use server";

import type { ChipTone } from "@prisma/client";
import { z } from "zod";
import { NotAuthorisedError, requireAdmin } from "@/lib/auth/staff";
import { checked, failure, fieldErrors, success, text, type FormState } from "@/lib/forms";
import {
  deleteTag,
  moveCategory,
  saveCategory,
  saveTag,
  SlugTakenError,
} from "@/lib/services/admin-catalog";
import { isValidSlug } from "@/lib/slug";

const slugField = z
  .string()
  .trim()
  .refine((v) => !v || isValidSlug(v), "Use lowercase letters, numbers and dashes only");

const categorySchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(60),
  slug: slugField,
  isActive: z.boolean(),
  filterGroups: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(40),
        options: z.array(z.string().trim().min(1).max(40)).min(1).max(20),
      }),
    )
    .max(6),
});

function parseGroups(raw: string) {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, rest = ""] = line.split(":");
      return {
        name: name.trim(),
        options: rest
          .split(",")
          .map((o) => o.trim())
          .filter(Boolean),
      };
    });
}

async function guarded(run: () => Promise<FormState>): Promise<FormState> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof NotAuthorisedError) return failure(error.message);
    if (error instanceof SlugTakenError)
      return failure(error.message, { fieldErrors: { slug: error.message } });
    throw error;
  }
}

export async function saveCategoryAction(
  id: string | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    const parsed = categorySchema.safeParse({
      name: text(form, "name"),
      slug: text(form, "slug"),
      isActive: checked(form, "isActive"),
      filterGroups: parseGroups(text(form, "filterGroups")),
    });
    if (!parsed.success)
      return failure(
        "Please check the fields. Filter groups: one per line, like “Thickness: 12 mm, 18 mm”.",
        { fieldErrors: fieldErrors(parsed.error) },
      );
    await saveCategory(id, parsed.data, admin.id);
    return success(undefined, id ? "Saved." : "Category added.");
  });
}

export async function moveCategoryAction(id: string, direction: -1 | 1) {
  const admin = await requireAdmin();
  if (direction !== 1 && direction !== -1) return;
  await moveCategory(id, direction, admin.id);
}

const tagSchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(40),
  slug: slugField,
  tone: z.enum(["ok", "info", "warn", "bad", "mute", "gold", "purple"]),
  showOnCard: z.boolean(),
  isActive: z.boolean(),
});

export async function saveTagAction(
  id: string | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    const parsed = tagSchema.safeParse({
      name: text(form, "name"),
      slug: text(form, "slug"),
      tone: text(form, "tone") as ChipTone,
      showOnCard: checked(form, "showOnCard"),
      isActive: checked(form, "isActive"),
    });
    if (!parsed.success)
      return failure("Please check the fields.", { fieldErrors: fieldErrors(parsed.error) });
    await saveTag(id, parsed.data, admin.id);
    return success(undefined, id ? "Saved." : "Tag added.");
  });
}

export async function deleteTagAction(id: string) {
  const admin = await requireAdmin();
  await deleteTag(id, admin.id);
}
