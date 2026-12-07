"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { NotAuthorisedError, requireAdmin } from "@/lib/auth/staff";
import { parseRupees } from "@/lib/format";
import { failure, success, text, type FormState } from "@/lib/forms";
import { saveSetting } from "@/lib/services/admin-content";
import {
  saveFurnishedPricing,
  saveSemiPricing,
  PricingChangedError,
  type FurnishedRow,
  type SemiRow,
} from "@/lib/services/admin-pricing";

function changedIds(form: FormData, fields: string[]) {
  return form.getAll("id").filter((id): id is string => {
    if (typeof id !== "string") return false;
    const values = fields.map((field) => text(form, `${field}:${id}`));
    return JSON.stringify(values) !== text(form, `original:${id}`);
  });
}

function money(form: FormData, key: string, label: string, errors: string[]) {
  const value = parseRupees(text(form, key));
  if (value === "invalid") {
    errors.push(`${label}: enter an amount in rupees`);
    return null;
  }
  return value;
}

function int(form: FormData, key: string, label: string, errors: string[]) {
  const t = text(form, key).trim();
  if (!t) return null;
  if (!/^\d+$/.test(t)) {
    errors.push(`${label}: enter a whole number`);
    return null;
  }
  return Number(t);
}

async function guarded(run: () => Promise<FormState>): Promise<FormState> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof NotAuthorisedError || error instanceof PricingChangedError)
      return failure(error.message);
    throw error;
  }
}

export async function saveFurnishedAction(_prev: FormState, form: FormData): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    const errors: string[] = [];
    const rows: FurnishedRow[] = changedIds(form, ["mode", "price", "stock"]).map((id) => {
      const name = text(form, `name:${id}`);
      const mode = text(form, `mode:${id}`) === "QUOTE" ? "QUOTE" : "FIXED";
      const price = money(form, `price:${id}`, name, errors);
      if (mode === "FIXED" && price == null) errors.push(`${name}: a fixed price is needed`);
      return {
        id,
        version: text(form, `version:${id}`),
        name,
        mode,
        price,
        stock: int(form, `stock:${id}`, name, errors),
        stockWas: int(form, `stockWas:${id}`, name, errors),
      };
    });
    if (rows.some((r) => !Number.isFinite(Date.parse(r.version))))
      return failure("Reload the pricing page and try again.");
    if (errors.length) return failure(errors.slice(0, 4).join(" · "));
    if (!rows.length) return success(undefined, "No pricing changes to save.");
    await saveFurnishedPricing(rows, admin.id);
    revalidatePath("/admin/pricing");
    return success(undefined, "Furnished prices saved. Other categories were not changed.");
  });
}

export async function saveSemiAction(_prev: FormState, form: FormData): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    const errors: string[] = [];
    const rows: SemiRow[] = changedIds(form, ["base", "polish", "days"]).map((id) => {
      const name = text(form, `name:${id}`);
      const base = money(form, `base:${id}`, name, errors);
      const polish = money(form, `polish:${id}`, name, errors);
      if (base == null) errors.push(`${name}: base price is needed`);
      return {
        id,
        version: text(form, `version:${id}`),
        base: base ?? 0,
        polish: polish ?? 0,
        extraDays: int(form, `days:${id}`, name, errors),
      };
    });
    if (rows.some((r) => !Number.isFinite(Date.parse(r.version))))
      return failure("Reload the pricing page and try again.");
    if (errors.length) return failure(errors.slice(0, 4).join(" · "));
    if (!rows.length) return success(undefined, "No pricing changes to save.");
    await saveSemiPricing(rows, admin.id);
    revalidatePath("/admin/pricing");
    return success(undefined, "Semi-Furnished prices saved. Other categories were not changed.");
  });
}

const optionLines = (label: string) =>
  z
    .string()
    .transform((v) =>
      v
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
    )
    .pipe(
      z
        .array(z.string().max(60, `${label}: keep each option under 60 characters`))
        .min(1, `${label}: add at least one option`)
        .max(12, `${label}: up to 12 options`),
    );

const freeOrderSchema = z.object({
  formMessage: z.string().trim().min(5).max(300),
  defaultAdvancePct: z.coerce.number().int().min(0).max(100),
  minOrderValue: z.number().int().min(0).nullable(),
  replyTarget: z.enum(["1 working day", "2 working days"]),
  kinds: optionLines("What to make"),
  woods: optionLines("Wood"),
  finishes: optionLines("Finish"),
  budgets: optionLines("Budget"),
});

export async function saveFreeOrderAction(_prev: FormState, form: FormData): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    const min = parseRupees(text(form, "minOrderValue"));
    if (min === "invalid") return failure("Minimum order value: enter an amount in rupees");
    const parsed = freeOrderSchema.safeParse({
      formMessage: text(form, "formMessage"),
      defaultAdvancePct: text(form, "defaultAdvancePct") || "0",
      minOrderValue: min,
      replyTarget: text(form, "replyTarget"),
      kinds: text(form, "kinds"),
      woods: text(form, "woods"),
      finishes: text(form, "finishes"),
      budgets: text(form, "budgets"),
    });
    if (!parsed.success)
      return failure(parsed.error.issues[0]?.message ?? "Please check the Free Order settings.");
    await saveSetting("freeOrder", parsed.data, admin.id);
    return success(undefined, "Free Order settings saved.");
  });
}
