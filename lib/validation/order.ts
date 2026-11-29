import { z } from "zod";
import { ORDER_STAGES, SIZE_UNITS } from "@/lib/orders";
import { emailField, phoneField } from "./enquiry";
import { dateField, dimension, filesField, money, optionalText, quantity } from "./fields";

const sizeUnit = z.enum(
  Object.keys(SIZE_UNITS) as [keyof typeof SIZE_UNITS, ...(keyof typeof SIZE_UNITS)[]],
);

export const freeOrderSchema = z.object({
  itemType: z.string().trim().min(1, "Choose what you would like made").max(60),
  description: z
    .string()
    .trim()
    .min(10, "Describe your idea in a few words (at least 10 characters)")
    .max(2000, "Keep the description under 2000 characters"),
  width: dimension,
  height: dimension,
  depth: dimension,
  sizeUnit,
  quantity,
  wood: optionalText(60),
  finish: optionalText(60),
  files: filesField(),
  name: z.string().trim().min(2, "Enter your name").max(80),
  phone: phoneField,
  email: emailField,
  cityPin: z.string().trim().min(3, "Enter your delivery city and PIN").max(80),
  neededBy: dateField,
  budget: optionalText(60),
  whatsappOptIn: z.boolean(),
});

export type FreeOrderInput = z.infer<typeof freeOrderSchema>;

export const FREE_ORDER_FIELDS = [
  "itemType",
  "description",
  "width",
  "height",
  "depth",
  "sizeUnit",
  "quantity",
  "wood",
  "finish",
  "files",
  "name",
  "phone",
  "email",
  "cityPin",
  "neededBy",
  "budget",
] as const;

export const ADMIN_ORDER_CATEGORIES = ["FURNISHED", "SEMI_FURNISHED", "FREE"] as const;
export const ADMIN_ORDER_SOURCES = ["PHONE", "WHATSAPP", "WORKSHOP", "ENQUIRY"] as const;

export const adminOrderSchema = z
  .object({
    phone: phoneField,
    name: z.string().trim().min(2, "Enter the customer's name").max(80),
    email: emailField,
    cityPin: optionalText(80),
    source: z.enum(ADMIN_ORDER_SOURCES),
    category: z.enum(ADMIN_ORDER_CATEGORIES, { message: "Choose a category" }),
    description: optionalText(2000),
    sizeText: optionalText(80),
    productId: optionalText(60),
    polish: z.enum(["", "yes", "no"]).transform((v) => (v === "" ? null : v === "yes")),
    quantity,
    quotedPrice: money("Quoted price"),
    advanceReceived: money("Advance"),
    status: z.enum(["RECEIVED", "CONFIRMED"]),
    promisedReadyDate: dateField,
    files: filesField(),
    shareLink: z.boolean(),
    enquiryRef: optionalText(40),
  })
  .superRefine((v, ctx) => {
    if (v.category === "FREE" && (!v.description || v.description.length < 5))
      ctx.addIssue({ code: "custom", path: ["description"], message: "Describe what to make" });
    if (v.category !== "FREE" && !v.productId)
      ctx.addIssue({ code: "custom", path: ["productId"], message: "Choose a product" });
    if (v.quotedPrice != null && v.advanceReceived != null && v.advanceReceived > v.quotedPrice)
      ctx.addIssue({
        code: "custom",
        path: ["advanceReceived"],
        message: "Advance can't be more than the quoted price",
      });
  });

export type AdminOrderInput = z.infer<typeof adminOrderSchema>;

export const pricingSchema = z
  .object({
    quotedPrice: money("Quoted price"),
    advanceReceived: money("Advance received"),
    promisedReadyDate: dateField,
  })
  .superRefine((v, ctx) => {
    if (v.quotedPrice != null && (v.advanceReceived ?? 0) > v.quotedPrice)
      ctx.addIssue({
        code: "custom",
        path: ["advanceReceived"],
        message: "Advance can't be more than the quoted price",
      });
  });

export const statusChangeSchema = z.object({
  status: z.enum(ORDER_STAGES),
  notify: z.boolean(),
});

export const shipmentSchema = z.object({
  courierName: optionalText(80),
  trackingNumber: optionalText(80),
});

export const noteSchema = z.object({
  body: z.string().trim().min(2, "Write a note").max(2000, "Keep the note under 2000 characters"),
  visibleToCustomer: z.boolean(),
  sendOnWhatsapp: z.boolean(),
});

export const cancelSchema = z.object({
  reason: z.string().trim().min(3, "Give a short reason").max(500),
  notify: z.boolean(),
});

export const resendLinkSchema = z.object({
  orderNo: z
    .string()
    .trim()
    .toUpperCase()
    .min(4, "Enter your order number")
    .max(20)
    .transform((v) => v.replace(/\s+/g, "")),
  phone: phoneField,
});
