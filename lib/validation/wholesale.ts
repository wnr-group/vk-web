import { z } from "zod";
import { phoneField } from "./enquiry";
import { dateField, filesField, gstin, optionalText, requiredEmailField } from "./fields";
import { passwordField } from "./staff";

export const BUSINESS_TYPES = [
  "INTERIOR_FIRM",
  "DEALER_RETAILER",
  "CONTRACTOR_BUILDER",
  "CARPENTER",
  "OTHER",
] as const;

export const buyerRegisterSchema = z.object({
  businessName: z.string().trim().min(2, "Enter your business name").max(120),
  businessType: z.enum(BUSINESS_TYPES, { message: "Choose your business type" }),
  gstin,
  cityState: z.string().trim().min(3, "Enter your city and state").max(120),
  address: optionalText(240),
  interests: z.array(z.string().regex(/^[a-z0-9-]{1,60}$/)).max(20),
  contactName: z.string().trim().min(2, "Enter the contact person's name").max(80),
  mobile: phoneField,
  email: requiredEmailField("Enter the email you will log in with"),
  password: passwordField,
  note: optionalText(1000),
  terms: z.literal(true, { message: "Please confirm this is a business account" }),
});

export type BuyerRegisterInput = z.infer<typeof buyerRegisterSchema>;

export const buyerLoginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your email or mobile number").max(160),
  password: z.string().min(1, "Enter your password").max(128),
  remember: z.boolean(),
});

export const buyerStatusChangeSchema = z.enum(["APPROVED", "ON_HOLD", "DEACTIVATED", "REJECTED"]);

export const quoteQuantity = z.coerce
  .number({ message: "Enter a quantity" })
  .int("Use a whole number")
  .min(1, "Enter at least 1")
  .max(1_000_000, "That quantity is too large");

export const quoteLineSchema = z.object({
  productId: z.string().regex(/^[a-z0-9]{10,40}$/),
  quantity: quoteQuantity,
});

export const quoteSubmitSchema = z.object({
  lines: z.array(quoteLineSchema).max(40),
  note: optionalText(1500),
  deliveryLocation: optionalText(160),
  requiredBy: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!v) return null;
      const date = new Date(`${v}T00:00:00Z`);
      if (Number.isNaN(date.getTime())) {
        ctx.addIssue({ code: "custom", message: "Choose a valid date" });
        return z.NEVER;
      }
      const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
      if (date < today) {
        ctx.addIssue({ code: "custom", message: "Choose today or a later date" });
        return z.NEVER;
      }
      return date;
    }),
  replyChannel: z.enum(["EMAIL_WHATSAPP", "EMAIL", "PHONE"]).default("EMAIL_WHATSAPP"),
  files: filesField(3),
});

export type QuoteSubmitInput = z.infer<typeof quoteSubmitSchema>;

export const quotePricesSchema = z.object({
  prices: z.array(
    z.object({
      itemId: z.string().regex(/^[a-z0-9]{10,40}$/),
      unitPrice: z.number().int().min(0).nullable(),
    }),
  ),
  note: optionalText(1500),
  validUntil: dateField,
  sendVia: z.enum(["EMAIL_WHATSAPP", "EMAIL"]).default("EMAIL_WHATSAPP"),
});

export type QuotePricesInput = z.infer<typeof quotePricesSchema>;

export const quoteStatusSchema = z.enum(["NEW", "QUOTED", "WON", "CLOSED"]);
