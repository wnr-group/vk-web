"use server";

import type { BannerPlacement, FaqPage } from "@prisma/client";
import { z } from "zod";
import { NotAuthorisedError, requireAdmin } from "@/lib/auth/staff";
import { checked, failure, fieldErrors, success, text, type FormState } from "@/lib/forms";
import {
  deleteBanner,
  deleteFaq,
  moveBanner,
  moveFaq,
  saveBanner,
  saveFaq,
  saveSetting,
  saveSiteImage,
} from "@/lib/services/admin-content";
import {
  homeRowSchema,
  SITE_IMAGE_SLOTS,
  SITE_VIDEO_SLOTS,
  statsSchema,
} from "@/lib/validation/settings";
import { isMp4, MAX_VIDEO_BYTES, MEDIA_IMAGE_KEY, VIDEO_KEY } from "@/lib/files";
import { BUCKETS, readObjectStart } from "@/lib/storage";

async function guarded(run: () => Promise<FormState>): Promise<FormState> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof NotAuthorisedError) return failure(error.message);
    throw error;
  }
}

const linkField = z
  .string()
  .trim()
  .max(300)
  .refine(
    (v) => !v || v.startsWith("/") || /^https:\/\//.test(v),
    "Use a site path like /products or a full https:// link",
  )
  .transform((v) => v || null);

const dateField = z
  .string()
  .trim()
  .transform((v) => (v ? new Date(`${v}T00:00:00+05:30`) : null));

const BANNER_PLACEMENTS: BannerPlacement[] = ["HOME_HERO", "HOME_TILE", "TICKER"];

const bannerSchema = z.object({
  title: z.string().trim().max(120),
  subtitle: z
    .string()
    .trim()
    .max(200)
    .transform((v) => v || null),
  highlight: z
    .string()
    .trim()
    .max(80)
    .transform((v) => v || null),
  videoKey: z
    .string()
    .trim()
    .transform((v) => v || null)
    .refine((v) => v === null || VIDEO_KEY.test(v), "Unknown video"),
  imageKey: z
    .string()
    .trim()
    .max(300)
    .transform((v) => v || null)
    .refine((v) => v === null || MEDIA_IMAGE_KEY.test(v), "Upload the photo again"),
  ctaLabel: z
    .string()
    .trim()
    .max(60)
    .transform((v) => v || null),
  ctaHref: linkField,
  isActive: z.boolean(),
  startsAt: dateField,
  endsAt: dateField,
});

export async function saveBannerAction(
  id: string | null,
  placement: BannerPlacement,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    if (!BANNER_PLACEMENTS.includes(placement)) return failure("Unknown banner section.");
    const parsed = bannerSchema.safeParse({
      title: text(form, "title"),
      subtitle: text(form, "subtitle"),
      highlight: text(form, "highlight"),
      imageKey: text(form, "imageKey"),
      videoKey: text(form, "videoKey"),
      ctaLabel: text(form, "ctaLabel"),
      ctaHref: text(form, "ctaHref"),
      isActive: checked(form, "isActive"),
      startsAt: text(form, "startsAt"),
      endsAt: text(form, "endsAt"),
    });
    if (!parsed.success)
      return failure("Please check the fields.", { fieldErrors: fieldErrors(parsed.error) });
    const data = parsed.data;
    if (placement !== "TICKER" && !data.title)
      return failure("Enter a title.", { fieldErrors: { title: "Enter a title" } });
    if (placement === "TICKER" && !data.title && !data.highlight && !data.subtitle)
      return failure("Write the ticker line.", {
        fieldErrors: { highlight: "Write the ticker line" },
      });
    if (placement !== "TICKER" && !data.imageKey)
      return failure("Upload a photo.", { fieldErrors: { imageKey: "Upload a photo" } });
    if (data.videoKey) {
      if (placement !== "HOME_HERO") return failure("Videos are only used on home page slides.");
      const file = await readObjectStart(BUCKETS.media, data.videoKey, 12);
      if (!file || !isMp4(file.head) || file.size > MAX_VIDEO_BYTES)
        return failure("That video couldn't be checked. Upload an MP4 up to 30 MB.", {
          fieldErrors: { videoKey: "Upload an MP4 up to 30 MB" },
        });
    }
    if (data.startsAt && data.endsAt && data.endsAt <= data.startsAt)
      return failure("The end date must be after the start date.", {
        fieldErrors: { endsAt: "Must be after the start date" },
      });
    await saveBanner(id, { placement, ...data }, admin.id);
    return success(
      undefined,
      id ? "Saved — the website is updated." : "Added — the website is updated.",
    );
  });
}

export async function deleteBannerAction(id: string) {
  const admin = await requireAdmin();
  await deleteBanner(id, admin.id);
}

export async function moveBannerAction(id: string, direction: -1 | 1) {
  const admin = await requireAdmin();
  if (direction !== 1 && direction !== -1) return;
  await moveBanner(id, direction, admin.id);
}

const faqSchema = z.object({
  question: z.string().trim().min(5, "Write the question").max(200),
  answer: z.string().trim().min(5, "Write the answer").max(1500),
  isActive: z.boolean(),
});

export async function saveFaqAction(
  id: string | null,
  page: FaqPage,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    if (page !== "HOME" && page !== "CUSTOM_MADE") return failure("Unknown FAQ page.");
    const parsed = faqSchema.safeParse({
      question: text(form, "question"),
      answer: text(form, "answer"),
      isActive: checked(form, "isActive"),
    });
    if (!parsed.success)
      return failure("Please check the fields.", { fieldErrors: fieldErrors(parsed.error) });
    await saveFaq(id, { page, ...parsed.data }, admin.id);
    return success(undefined, id ? "Saved." : "Question added.");
  });
}

export async function deleteFaqAction(id: string) {
  const admin = await requireAdmin();
  await deleteFaq(id, admin.id);
}

export async function moveFaqAction(id: string, direction: -1 | 1) {
  const admin = await requireAdmin();
  if (direction !== 1 && direction !== -1) return;
  await moveFaq(id, direction, admin.id);
}

export async function saveStatsAction(_prev: FormState, form: FormData): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    const parsed = statsSchema.safeParse({
      years: text(form, "years").trim(),
      craftsmen: text(form, "craftsmen").trim(),
      piecesDelivered: text(form, "piecesDelivered").trim(),
      wholesalePartners: text(form, "wholesalePartners").trim(),
    });
    if (!parsed.success || Object.values(parsed.data).some((v) => !v || v.length > 12))
      return failure("Fill every number (up to 12 characters, e.g. 25+ or 3,500+).");
    await saveSetting("stats", parsed.data, admin.id);
    return success(undefined, "Stats saved.");
  });
}

export async function saveHomeRowsAction(_prev: FormState, form: FormData): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    const rows = text(form, "rows")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const [title = "", href = "", slugs = ""] = line.split("|").map((p) => p.trim());
        return {
          title,
          href,
          categorySlugs: slugs
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        };
      });
    const parsed = z.array(homeRowSchema).max(6).safeParse(rows);
    if (!parsed.success || parsed.data.some((r) => !r.title || !r.href.startsWith("/"))) {
      return failure("Each line: Title | /link | category-slug, another-slug");
    }
    await saveSetting("home.rows", parsed.data, admin.id);
    return success(undefined, "Home rows saved.");
  });
}

export async function saveSiteImageAction(slot: string, key: string | null): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    if (!Object.hasOwn(SITE_IMAGE_SLOTS, slot)) return failure("Unknown photo slot.");
    const video = SITE_VIDEO_SLOTS.includes(slot);
    if (key !== null && !(video ? VIDEO_KEY : MEDIA_IMAGE_KEY).test(key))
      return failure(video ? "Upload the video again." : "Upload the photo again.");
    await saveSiteImage(slot, key, admin.id);
    return success(undefined, "Photo saved.");
  });
}
