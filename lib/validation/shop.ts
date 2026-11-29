import { z } from "zod";
import { INDIAN_STATES } from "@/lib/shop";
import { phoneField } from "./enquiry";
import { gstin, optionalText, requiredEmailField } from "./fields";

const requiredEmail = requiredEmailField("Enter your email for the receipt");

export const checkoutSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your name").max(80),
    phone: phoneField,
    email: requiredEmail,
    delivery: z.enum(["SHIP", "PICKUP"]),
    address: optionalText(200),
    city: optionalText(80),
    state: optionalText(60),
    pin: optionalText(6),
    gstin,
    method: z.enum(["upi", "card", "netbanking"]).default("upi"),
    terms: z.literal(true, { message: "Please accept the terms to continue" }),
  })
  .superRefine((v, ctx) => {
    if (v.delivery !== "SHIP") return;
    if (!v.address || v.address.length < 6)
      ctx.addIssue({ code: "custom", path: ["address"], message: "Enter the delivery address" });
    if (!v.city) ctx.addIssue({ code: "custom", path: ["city"], message: "Enter the city" });
    if (!v.state || !(INDIAN_STATES as readonly string[]).includes(v.state))
      ctx.addIssue({ code: "custom", path: ["state"], message: "Choose the state" });
    if (!v.pin || !/^[1-9]\d{5}$/.test(v.pin))
      ctx.addIssue({ code: "custom", path: ["pin"], message: "Enter a 6-digit PIN code" });
  });

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const shopSettingsSchema = z.object({
  shippingFee: z.number().int().min(0),
  freeShippingAbove: z.number().int().min(0).nullable(),
  deliveryDays: z.string().trim().min(2).max(40),
  pickupEnabled: z.boolean(),
  pickupNote: z.string().trim().max(120),
  legalName: z.string().trim().min(2).max(120),
  gstin,
  address: z.string().trim().min(5).max(300),
  state: z.enum(INDIAN_STATES),
  defaultGstRatePct: z.number().min(0).max(28),
});

export const pageSchema = z.object({
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(20, "Write the page text (at least a few lines)").max(30_000),
});
