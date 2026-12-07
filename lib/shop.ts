import { z } from "zod";

export const SHOP_CHANNELS = ["FURNISHED", "SEMI_FURNISHED"] as const;
export type ShopChannel = (typeof SHOP_CHANNELS)[number];

export const CHANNEL_PATHS: Record<ShopChannel, string> = {
  FURNISHED: "/custom-made/furnished",
  SEMI_FURNISHED: "/custom-made/semi-furnished",
};

export const cartLineSchema = z.object({
  productId: z.string().min(1).max(40),
  channel: z.enum(SHOP_CHANNELS),
  polish: z.boolean().default(false),
  qty: z.number().int().min(1).max(20),
});

export const MAX_CART_LINES = 30;
export const cartSchema = z.array(cartLineSchema).max(MAX_CART_LINES);
// Older clients could save one extra line. Allow shoppers to view and remove it.
export const savedCartSchema = z.array(cartLineSchema).max(MAX_CART_LINES + 1);

export type CartLine = z.infer<typeof cartLineSchema>;

export function lineKey(line: Pick<CartLine, "productId" | "channel" | "polish">) {
  return `${line.channel}:${line.productId}:${line.channel === "SEMI_FURNISHED" && line.polish ? "p" : "n"}`;
}

export type PricedProduct = {
  id: string;
  inFurnished: boolean;
  inSemiFurnished: boolean;
  furnishedPriceMode: "FIXED" | "QUOTE" | null;
  furnishedPrice: number | null;
  semiBasePrice: number | null;
  semiPolishPrice: number | null;
  stock: number | null;
};

export type PriceResult =
  | { ok: true; unitPrice: number; polishPrice: number; lineTotal: number }
  | { ok: false; reason: string };

export function priceLine(product: PricedProduct, line: CartLine): PriceResult {
  if (line.channel === "FURNISHED") {
    if (!product.inFurnished) return { ok: false, reason: "No longer sold online" };
    if (product.furnishedPriceMode !== "FIXED" || product.furnishedPrice == null)
      return { ok: false, reason: "Price on request — ask for a quote" };
    if (product.stock != null && product.stock < line.qty) {
      return { ok: false, reason: product.stock > 0 ? `Only ${product.stock} left` : "Sold out" };
    }
    return {
      ok: true,
      unitPrice: product.furnishedPrice,
      polishPrice: 0,
      lineTotal: product.furnishedPrice * line.qty,
    };
  }
  if (!product.inSemiFurnished || product.semiBasePrice == null)
    return { ok: false, reason: "No longer sold online" };
  const polishPrice = line.polish ? (product.semiPolishPrice ?? 0) : 0;
  return {
    ok: true,
    unitPrice: product.semiBasePrice,
    polishPrice,
    lineTotal: (product.semiBasePrice + polishPrice) * line.qty,
  };
}

export type ShopSettings = {
  shippingFee: number;
  freeShippingAbove: number | null;
  deliveryDays: string;
  pickupEnabled: boolean;
  pickupNote: string;
  legalName: string;
  gstin: string | null;
  address: string;
  state: string;
  defaultGstRatePct: number;
};

export const defaultShopSettings: ShopSettings = {
  shippingFee: 250_000,
  freeShippingAbove: 2_500_000,
  deliveryDays: "5–8 days",
  pickupEnabled: true,
  pickupNote: "We WhatsApp you when it’s ready",
  legalName: "Lakshmi Wood Carvings",
  gstin: null,
  address: "No. 24, Woodcraft Street, Ambattur Industrial Estate, Chennai – 600058",
  state: "Tamil Nadu",
  defaultGstRatePct: 18,
};

export function shippingFor(
  subtotal: number,
  delivery: "SHIP" | "PICKUP",
  settings: Pick<ShopSettings, "shippingFee" | "freeShippingAbove">,
) {
  if (delivery === "PICKUP") return 0;
  if (settings.freeShippingAbove != null && subtotal >= settings.freeShippingAbove) return 0;
  return settings.shippingFee;
}

export type GstSplit = { taxable: number; cgst: number; sgst: number; igst: number; tax: number };

export function splitGst(inclusiveAmount: number, ratePct: number, sameState: boolean): GstSplit {
  const taxable = Math.round((inclusiveAmount * 100) / (100 + ratePct));
  const tax = inclusiveAmount - taxable;
  if (!sameState) return { taxable, cgst: 0, sgst: 0, igst: tax, tax };
  const cgst = Math.floor(tax / 2);
  return { taxable, cgst, sgst: tax - cgst, igst: 0, tax };
}

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;

export const LEGAL_PAGES = {
  privacy: "Privacy policy",
  terms: "Terms & conditions",
  "shipping-policy": "Shipping policy",
  "return-policy": "Return & refund policy",
} as const;

export type LegalSlug = keyof typeof LEGAL_PAGES;

export type PageBlock = { type: "h2" | "p" | "li"; text: string };

export function parsePageBody(body: string): PageBlock[] {
  return body
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .flatMap((chunk): PageBlock[] => {
      const text = chunk.trim();
      if (!text) return [];
      if (text.startsWith("## ")) return [{ type: "h2", text: text.slice(3).trim() }];
      const lines = text.split("\n");
      if (lines.every((l) => /^[-•]\s+/.test(l.trim())))
        return lines.map((l) => ({ type: "li", text: l.trim().replace(/^[-•]\s+/, "") }));
      return [{ type: "p", text: lines.join(" ") }];
    });
}

export type InvoiceInputLine = {
  description: string;
  hsn: string | null;
  qty: number;
  ratePct: number;
  amount: number;
};

export type InvoiceRow = InvoiceInputLine & GstSplit;

export function buildInvoice(lines: InvoiceInputLine[], sameState: boolean) {
  const rows: InvoiceRow[] = lines.map((l) => ({
    ...l,
    ...splitGst(l.amount, l.ratePct, sameState),
  }));
  const sum = (key: keyof GstSplit | "amount") => rows.reduce((n, r) => n + r[key], 0);
  return {
    rows,
    taxable: sum("taxable"),
    cgst: sum("cgst"),
    sgst: sum("sgst"),
    igst: sum("igst"),
    tax: sum("tax"),
    total: sum("amount"),
  };
}
