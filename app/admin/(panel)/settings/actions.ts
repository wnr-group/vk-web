"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { NotAuthorisedError, requireAdmin } from "@/lib/auth/staff";
import { echo, failure, fieldErrors, success, text, type FormState } from "@/lib/forms";
import { rupeesToPaise } from "@/lib/format";
import { formatIndianMobile, normalizeIndianMobile } from "@/lib/phone";
import { saveSetting } from "@/lib/services/admin-content";
import {
  createStaff,
  LastAdminError,
  setStaffRole,
  StaffConflictError,
} from "@/lib/services/staff";
import { shopSettingsSchema } from "@/lib/validation/shop";
import { newEmployeeSchema } from "@/lib/validation/staff";

async function guarded<T>(run: () => Promise<FormState<T>>): Promise<FormState<T>> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof NotAuthorisedError || error instanceof LastAdminError)
      return failure(error.message);
    if (error instanceof StaffConflictError)
      return failure(error.message, { fieldErrors: { [error.field]: error.message } });
    throw error;
  }
}

const contactForm = z.object({
  phone: z
    .string()
    .transform(
      (v, ctx) =>
        normalizeIndianMobile(v) ??
        (ctx.addIssue({ code: "custom", message: "Enter a 10-digit mobile number" }), z.NEVER),
    ),
  whatsapp: z
    .string()
    .transform(
      (v, ctx) =>
        normalizeIndianMobile(v) ??
        (ctx.addIssue({ code: "custom", message: "Enter a 10-digit WhatsApp number" }), z.NEVER),
    ),
  addressShort: z.string().trim().min(3).max(80),
  addressFull: z.string().trim().min(5).max(200),
  hours: z.string().trim().min(3).max(80),
});

export async function saveContactAction(_prev: FormState, form: FormData): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    const parsed = contactForm.safeParse(
      echo(form, ["phone", "whatsapp", "addressShort", "addressFull", "hours"]),
    );
    if (!parsed.success)
      return failure("Please check the highlighted fields.", {
        fieldErrors: fieldErrors(parsed.error),
      });
    const { phone, whatsapp, ...rest } = parsed.data;
    const display = formatIndianMobile(phone);
    await saveSetting(
      "contact",
      {
        phoneDisplay: display,
        phoneShort: display.replace(/^\+91 /, ""),
        phoneHref: `tel:${phone}`,
        whatsappHref: `https://wa.me/${whatsapp.replace(/\D/g, "")}`,
        ...rest,
      },
      admin.id,
    );
    return success(
      undefined,
      "Contact details saved — header, footer and contact page are updated.",
    );
  });
}

const urlField = z
  .string()
  .trim()
  .refine((v) => !v || /^https:\/\/[^\s]+$/.test(v), "Use a full https:// link");

export async function saveSocialAction(_prev: FormState, form: FormData): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    const parsed = z
      .object({ instagram: urlField, facebook: urlField })
      .safeParse(echo(form, ["instagram", "facebook"]));
    if (!parsed.success)
      return failure("Please check the links.", { fieldErrors: fieldErrors(parsed.error) });
    await saveSetting("social", parsed.data, admin.id);
    return success(undefined, "Social links saved.");
  });
}

export async function saveNotificationsAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    const emails = text(form, "emails")
      .split(/[\n,;]+/)
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    const parsed = z.array(z.email()).min(1, "Add at least one email").max(5).safeParse(emails);
    if (!parsed.success)
      return failure("Enter 1–5 valid email addresses, one per line.", {
        fieldErrors: { emails: "Enter valid email addresses" },
      });
    await saveSetting("notifications", { emails: [...new Set(parsed.data)] }, admin.id);
    return success(undefined, "Saved — new enquiries will be emailed to these inboxes.");
  });
}

export type AdminCredentials = { name: string; phone: string; staffCode: string; password: string };

export async function createAdminAction(
  _prev: FormState<AdminCredentials>,
  form: FormData,
): Promise<FormState<AdminCredentials>> {
  return guarded(async () => {
    const admin = await requireAdmin();
    const values = echo(form, ["name", "phone", "email", "tempPassword"]);
    const parsed = newEmployeeSchema.safeParse({ ...values, team: null });
    if (!parsed.success)
      return failure("Please check the highlighted fields.", {
        fieldErrors: fieldErrors(parsed.error),
        values,
      });
    const user = await createStaff({ ...parsed.data, role: "ADMIN" }, admin.id);
    revalidatePath("/admin/settings");
    revalidatePath("/admin/employees");
    return success({
      name: user.name,
      phone: user.phone,
      staffCode: user.staffCode,
      password: parsed.data.tempPassword,
    });
  });
}

export async function setRoleAction(id: string, role: "ADMIN" | "EMPLOYEE"): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    if (role !== "ADMIN" && role !== "EMPLOYEE") return failure("Choose a role.");
    await setStaffRole(id, role, admin.id);
    revalidatePath("/admin/settings");
    revalidatePath("/admin/employees");
    return success(undefined, role === "ADMIN" ? "Promoted to admin." : "Changed to employee.");
  });
}

const shopForm = z.object({
  shippingFee: z.coerce.number().min(0, "Enter 0 or more").max(1_00_000),
  freeShippingAbove: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!v) return null;
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) {
        ctx.addIssue({ code: "custom", message: "Enter an amount, or leave empty" });
        return z.NEVER;
      }
      return n;
    }),
  defaultGstRatePct: z.coerce.number().min(0).max(28),
});

export async function saveShopSettingsAction(_prev: FormState, form: FormData): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    const money = shopForm.safeParse({
      shippingFee: text(form, "shippingFee") || "0",
      freeShippingAbove: text(form, "freeShippingAbove"),
      defaultGstRatePct: text(form, "defaultGstRatePct") || "18",
    });
    const parsed = shopSettingsSchema.safeParse({
      shippingFee: money.success ? rupeesToPaise(money.data.shippingFee) : 0,
      freeShippingAbove:
        money.success && money.data.freeShippingAbove != null
          ? rupeesToPaise(money.data.freeShippingAbove)
          : null,
      defaultGstRatePct: money.success ? money.data.defaultGstRatePct : 18,
      deliveryDays: text(form, "deliveryDays"),
      pickupEnabled: form.get("pickupEnabled") === "on",
      pickupNote: text(form, "pickupNote"),
      legalName: text(form, "legalName"),
      gstin: text(form, "gstin"),
      address: text(form, "address"),
      state: text(form, "state"),
    });
    if (!money.success || !parsed.success)
      return failure("Please check the highlighted fields.", {
        fieldErrors: {
          ...(money.success ? {} : fieldErrors(money.error)),
          ...(parsed.success ? {} : fieldErrors(parsed.error)),
        },
      });
    await saveSetting("shop", parsed.data, admin.id);
    return success(undefined, "Shop settings saved.");
  });
}
