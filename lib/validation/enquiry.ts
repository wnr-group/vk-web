import { z } from "zod";
import { normalizeIndianMobile } from "@/lib/phone";

export const ENQUIRY_TYPES = {
  QUOTE: "Get a Quote",
  PRODUCT: "Product enquiry",
  CUSTOM: "Custom order question",
  OTHER: "Something else",
} as const;
export type EnquiryTypeKey = keyof typeof ENQUIRY_TYPES;

export const ENQUIRY_STATUS_LABELS = { NEW: "New", REPLIED: "Replied", CLOSED: "Closed" } as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .transform((v) => v || null);

export const phoneField = z
  .string()
  .trim()
  .min(1, "Enter your mobile number")
  .transform((v, ctx) => {
    const phone = normalizeIndianMobile(v);
    if (!phone) {
      ctx.addIssue({ code: "custom", message: "Enter a 10-digit mobile number" });
      return z.NEVER;
    }
    return phone;
  });

export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .max(160)
  .refine((v) => !v || z.email().safeParse(v).success, "Enter a valid email address")
  .transform((v) => v || null);

export const enquirySchema = z.object({
  type: z.enum(["QUOTE", "PRODUCT", "CUSTOM", "OTHER"], { message: "Choose what this is about" }),
  name: z.string().trim().min(2, "Enter your name").max(80),
  phone: phoneField,
  email: emailField,
  city: optionalText(80),
  productSlug: optionalText(160),
  productName: optionalText(160),
  quantity: optionalText(40),
  message: z
    .string()
    .trim()
    .min(5, "Tell us a little about what you need")
    .max(2000, "Keep the message under 2000 characters"),
  whatsappOptIn: z.boolean(),
  sourcePage: optionalText(200),
});

export type EnquiryInput = z.infer<typeof enquirySchema>;

export const enquiryUpdateSchema = z.object({
  status: z.enum(["NEW", "REPLIED", "CLOSED"]),
  adminNote: optionalText(2000),
});

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
  source: optionalText(80),
});
