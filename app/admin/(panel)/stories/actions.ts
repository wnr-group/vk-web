"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { NotAuthorisedError, requireAdmin } from "@/lib/auth/staff";
import { checked, failure, fieldErrors, success, text, type FormState } from "@/lib/forms";
import { isValidSlug, slugify } from "@/lib/slug";
import { deleteStory, saveStory, StorySlugTakenError } from "@/lib/services/stories";

const storySchema = z.object({
  title: z.string().trim().min(5, "Write a title").max(160),
  slug: z.string().trim().max(80).refine(isValidSlug, "Use lowercase letters, numbers and dashes"),
  category: z.string().trim().min(2, "e.g. Craft, Guide").max(30),
  readMinutes: z.coerce.number().int().min(1).max(60),
  excerpt: z.string().trim().min(10, "Write one or two sentences").max(300),
  body: z.string().trim().min(40, "Write the story").max(40_000),
  coverKey: z
    .string()
    .trim()
    .transform((v) => v || null)
    .refine((v) => v === null || /^stories\/[\w.-]+$/.test(v), "Upload the cover again"),
  isPublished: z.boolean(),
});

export async function saveStoryAction(
  id: string | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  let savedId: string;
  try {
    const admin = await requireAdmin();
    const title = text(form, "title");
    const parsed = storySchema.safeParse({
      title,
      slug: text(form, "slug") || slugify(title),
      category: text(form, "category"),
      readMinutes: text(form, "readMinutes") || "4",
      excerpt: text(form, "excerpt"),
      body: text(form, "body"),
      coverKey: text(form, "coverKey"),
      isPublished: checked(form, "isPublished"),
    });
    if (!parsed.success)
      return failure("Please check the highlighted fields.", {
        fieldErrors: fieldErrors(parsed.error),
      });
    savedId = (await saveStory(id, parsed.data, admin.id)).id;
  } catch (error) {
    if (error instanceof StorySlugTakenError)
      return failure(error.message, { fieldErrors: { slug: error.message } });
    if (error instanceof NotAuthorisedError) return failure(error.message);
    throw error;
  }
  if (!id) redirect(`/admin/stories/${savedId}?created=1`);
  return success(undefined, "Saved — the website is updated.");
}

export async function deleteStoryAction(id: string) {
  const admin = await requireAdmin();
  await deleteStory(id, admin.id);
  redirect("/admin/stories");
}
