import { z } from "zod";
import { MAX_ORDER_FILES, ORDER_FILE_KEY } from "@/lib/files";
import { parseRupees } from "@/lib/format";

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .transform((v) => v || null);

export const dimension = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (!v) return null;
    const n = Number(v.replace(",", "."));
    if (!Number.isFinite(n) || n <= 0 || n > 100_000) {
      ctx.addIssue({ code: "custom", message: "Enter a number" });
      return z.NEVER;
    }
    return Math.round(n * 100) / 100;
  });

export const quantity = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = Number(v || "1");
    if (!Number.isInteger(n) || n < 1 || n > 999) {
      ctx.addIssue({ code: "custom", message: "Enter a quantity from 1 to 999" });
      return z.NEVER;
    }
    return n;
  });

export const dateField = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (!v) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(`${v}T00:00:00Z`))) {
      ctx.addIssue({ code: "custom", message: "Choose a valid date" });
      return z.NEVER;
    }
    return new Date(`${v}T00:00:00Z`);
  });

export const money = (label: string) =>
  z.string().transform((v, ctx) => {
    const value = parseRupees(v);
    if (value === "invalid") {
      ctx.addIssue({ code: "custom", message: `${label}: enter an amount in rupees` });
      return z.NEVER;
    }
    return value;
  });

export const orderFileSchema = z.object({
  key: z.string().regex(ORDER_FILE_KEY, "Unknown file"),
  name: z.string().trim().min(1).max(120),
});

export const filesField = (max = MAX_ORDER_FILES) =>
  z
    .string()
    .transform((v, ctx) => {
      if (!v) return [];
      try {
        return JSON.parse(v) as unknown;
      } catch {
        ctx.addIssue({ code: "custom", message: "Please re-attach your files" });
        return z.NEVER;
      }
    })
    .pipe(z.array(orderFileSchema).max(max, `Attach up to ${max} files`));

export const requiredEmailField = (message: string) =>
  z.string().trim().toLowerCase().min(1, message).pipe(z.email("Enter a valid email address"));

export const GSTIN_PATTERN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export const gstin = z
  .string()
  .trim()
  .toUpperCase()
  .refine((v) => !v || GSTIN_PATTERN.test(v), "Enter a valid 15-character GSTIN")
  .transform((v) => v || null);
