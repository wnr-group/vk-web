import { z } from "zod";
import { parseRupees } from "@/lib/format";
import { isValidSlug } from "@/lib/slug";
import { MEDIA_IMAGE_KEY, VIDEO_KEY } from "@/lib/files";

const trimmed = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`);
const optional = (max: number) => trimmed(max).transform((v) => v || null);

export const rupeesField = z.string().transform((v, ctx) => {
  const paise = parseRupees(v);
  if (paise === "invalid") {
    ctx.addIssue({ code: "custom", message: "Enter an amount in rupees, e.g. 38500" });
    return z.NEVER;
  }
  return paise;
});

const intField = (label: string, max = 1_000_000) =>
  z.string().transform((v, ctx) => {
    const t = v.trim();
    if (!t) return null;
    if (!/^\d+$/.test(t) || Number(t) > max) {
      ctx.addIssue({ code: "custom", message: `${label} must be a whole number` });
      return z.NEVER;
    }
    return Number(t);
  });

const decimalField = (label: string, max: number) =>
  z.string().transform((v, ctx) => {
    const t = v.trim();
    if (!t) return null;
    if (!/^\d+(\.\d{1,2})?$/.test(t) || Number(t) > max) {
      ctx.addIssue({ code: "custom", message: `${label} must be a number up to ${max}` });
      return z.NEVER;
    }
    return Number(t);
  });

export const specRowSchema = z.object({ k: trimmed(60).min(1), v: trimmed(200).min(1) });
export const imageRefSchema = z.object({
  key: z.string().regex(MEDIA_IMAGE_KEY, "Upload the photo again"),
  alt: trimmed(200),
});

export const productSchema = z
  .object({
    name: trimmed(160).min(2, "Enter the product name"),
    slug: trimmed(80).refine(
      (v) => !v || isValidSlug(v),
      "Use lowercase letters, numbers and dashes only",
    ),
    categoryId: z.string().min(1, "Choose a category"),
    sku: optional(60),
    summary: trimmed(200),
    description: trimmed(5000),
    specs: z.array(specRowSchema).max(30),
    images: z.array(imageRefSchema).max(20),
    videoKey: optional(120).refine((v) => !v || VIDEO_KEY.test(v), "Upload the video again"),
    tagIds: z.array(z.string()).max(20),
    filterValues: z.array(trimmed(40).min(1)).max(40),
    status: z.enum(["PUBLISHED", "HIDDEN"]),
    isFeatured: z.boolean(),
    inCatalogue: z.boolean(),
    inWholesale: z.boolean(),
    inFurnished: z.boolean(),
    inSemiFurnished: z.boolean(),
    catalogPriceFrom: rupeesField,
    catalogPriceUnit: optional(30),
    catalogPriceIsFrom: z.boolean(),
    moq: intField("MOQ"),
    moqUnit: optional(30),
    furnishedPriceMode: z.enum(["FIXED", "QUOTE"]).nullable(),
    furnishedPrice: rupeesField,
    stock: intField("Stock"),
    shippingNote: optional(300),
    dispatchDays: intField("Dispatch days", 365),
    semiBasePrice: rupeesField,
    semiPolishPrice: rupeesField,
    semiPolishExtraDays: intField("Extra days", 365),
    hsnCode: optional(12).refine((v) => !v || /^\d{4,8}$/.test(v), "HSN code is 4–8 digits"),
    gstRatePct: decimalField("GST %", 28),
    weightKg: decimalField("Weight", 10_000),
  })
  .superRefine((p, ctx) => {
    if (
      !p.inCatalogue &&
      !p.inWholesale &&
      !p.inFurnished &&
      !p.inSemiFurnished &&
      p.status === "PUBLISHED"
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["inCatalogue"],
        message: "Choose at least one place where this product shows, or hide it",
      });
    }
    if (p.inFurnished) {
      if (!p.furnishedPriceMode)
        ctx.addIssue({
          code: "custom",
          path: ["furnishedPriceMode"],
          message: "Choose Fixed price or Get Quote",
        });
      if (p.furnishedPriceMode === "FIXED" && p.furnishedPrice == null)
        ctx.addIssue({
          code: "custom",
          path: ["furnishedPrice"],
          message: "Enter the Furnished price",
        });
    }
    if (p.inSemiFurnished) {
      if (p.semiBasePrice == null)
        ctx.addIssue({ code: "custom", path: ["semiBasePrice"], message: "Enter the base price" });
      if (p.semiPolishPrice == null)
        ctx.addIssue({
          code: "custom",
          path: ["semiPolishPrice"],
          message: "Enter the polishing price (0 if free)",
        });
    }
  });

export type ProductInput = z.infer<typeof productSchema>;
