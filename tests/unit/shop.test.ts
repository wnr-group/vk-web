import { describe, expect, it } from "vitest";
import { hmacHex, verifyPaymentSignature, verifyWebhookSignature } from "@/lib/payments/signature";
import {
  buildInvoice,
  cartSchema,
  lineKey,
  parsePageBody,
  priceLine,
  shippingFor,
  splitGst,
  type PricedProduct,
} from "@/lib/shop";
import { checkoutSchema } from "@/lib/validation/shop";

const product: PricedProduct = {
  id: "p1",
  inFurnished: true,
  inSemiFurnished: true,
  furnishedPriceMode: "FIXED",
  furnishedPrice: 3_850_000,
  semiBasePrice: 4_200_000,
  semiPolishPrice: 650_000,
  stock: 3,
};

describe("priceLine", () => {
  it("prices a fixed Furnished piece from the database price", () => {
    expect(
      priceLine(product, { productId: "p1", channel: "FURNISHED", polish: true, qty: 2 }),
    ).toEqual({
      ok: true,
      unitPrice: 3_850_000,
      polishPrice: 0,
      lineTotal: 7_700_000,
    });
  });

  it("refuses Furnished pieces that are quoted or short of stock", () => {
    expect(
      priceLine(
        { ...product, furnishedPriceMode: "QUOTE" },
        { productId: "p1", channel: "FURNISHED", polish: false, qty: 1 },
      ),
    ).toMatchObject({ ok: false, reason: "Price on request — ask for a quote" });
    expect(
      priceLine(product, { productId: "p1", channel: "FURNISHED", polish: false, qty: 4 }),
    ).toEqual({ ok: false, reason: "Only 3 left" });
    expect(
      priceLine(
        { ...product, stock: 0 },
        { productId: "p1", channel: "FURNISHED", polish: false, qty: 1 },
      ),
    ).toEqual({ ok: false, reason: "Sold out" });
  });

  it("adds polishing only when chosen on Semi-Furnished lines", () => {
    expect(
      priceLine(product, { productId: "p1", channel: "SEMI_FURNISHED", polish: true, qty: 1 }),
    ).toMatchObject({ ok: true, lineTotal: 4_850_000, polishPrice: 650_000 });
    expect(
      priceLine(product, { productId: "p1", channel: "SEMI_FURNISHED", polish: false, qty: 2 }),
    ).toMatchObject({ ok: true, lineTotal: 8_400_000, polishPrice: 0 });
  });
});

describe("cart", () => {
  it("keys lines by channel, product and polish choice", () => {
    expect(lineKey({ productId: "a", channel: "SEMI_FURNISHED", polish: true })).toBe(
      "SEMI_FURNISHED:a:p",
    );
    expect(lineKey({ productId: "a", channel: "FURNISHED", polish: true })).toBe("FURNISHED:a:n");
  });

  it("rejects tampered quantities", () => {
    expect(cartSchema.safeParse([{ productId: "a", channel: "FURNISHED", qty: 0 }]).success).toBe(
      false,
    );
    expect(cartSchema.safeParse([{ productId: "a", channel: "FURNISHED", qty: 99 }]).success).toBe(
      false,
    );
  });
});

describe("shippingFor", () => {
  const settings = { shippingFee: 250_000, freeShippingAbove: 2_500_000 };
  it("charges the flat fee below the threshold and nothing above it", () => {
    expect(shippingFor(1_000_000, "SHIP", settings)).toBe(250_000);
    expect(shippingFor(2_500_000, "SHIP", settings)).toBe(0);
  });
  it("is free for pick-up and when there is no threshold only the fee applies", () => {
    expect(shippingFor(1_000_000, "PICKUP", settings)).toBe(0);
    expect(shippingFor(9_000_000, "SHIP", { shippingFee: 250_000, freeShippingAbove: null })).toBe(
      250_000,
    );
  });
});

describe("GST", () => {
  it("splits CGST and SGST inside the state and IGST outside, adding up exactly", () => {
    const inside = splitGst(1_180_000, 18, true);
    expect(inside).toEqual({
      taxable: 1_000_000,
      cgst: 90_000,
      sgst: 90_000,
      igst: 0,
      tax: 180_000,
    });
    const outside = splitGst(1_180_000, 18, false);
    expect(outside).toEqual({ taxable: 1_000_000, cgst: 0, sgst: 0, igst: 180_000, tax: 180_000 });
    const odd = splitGst(3_850_001, 12, true);
    expect(odd.taxable + odd.cgst + odd.sgst).toBe(3_850_001);
  });

  it("builds invoice totals that equal the amount paid", () => {
    const invoice = buildInvoice(
      [
        { description: "Mandir", hsn: "4420", qty: 1, ratePct: 12, amount: 3_850_000 },
        { description: "Shipping", hsn: null, qty: 1, ratePct: 18, amount: 250_000 },
      ],
      true,
    );
    expect(invoice.total).toBe(4_100_000);
    expect(invoice.taxable + invoice.cgst + invoice.sgst).toBe(4_100_000);
    expect(invoice.igst).toBe(0);
  });
});

describe("payment signatures", () => {
  it("verifies Razorpay-style HMAC signatures and rejects tampering", () => {
    const signature = hmacHex("secret", "order_1|pay_1");
    expect(verifyPaymentSignature("secret", "order_1", "pay_1", signature)).toBe(true);
    expect(verifyPaymentSignature("secret", "order_1", "pay_2", signature)).toBe(false);
    expect(verifyPaymentSignature("other", "order_1", "pay_1", signature)).toBe(false);
  });

  it("verifies webhook bodies byte for byte", () => {
    const body = '{"event":"payment.captured"}';
    const signature = hmacHex("hook", body);
    expect(verifyWebhookSignature("hook", body, signature)).toBe(true);
    expect(verifyWebhookSignature("hook", `${body} `, signature)).toBe(false);
  });
});

describe("checkout validation", () => {
  const base = {
    name: "Arun Prakash",
    phone: "9884055210",
    email: "arun@example.com",
    delivery: "SHIP",
    address: "12, 3rd Cross Street",
    city: "Chennai",
    state: "Tamil Nadu",
    pin: "600020",
    gstin: "",
    method: "upi",
    terms: true,
  };
  it("needs the address only when shipping", () => {
    expect(checkoutSchema.safeParse(base).success).toBe(true);
    expect(checkoutSchema.safeParse({ ...base, pin: "60002" }).success).toBe(false);
    expect(
      checkoutSchema.safeParse({ ...base, delivery: "PICKUP", address: "", pin: "" }).success,
    ).toBe(true);
  });
  it("requires the terms and a valid GSTIN when given", () => {
    expect(checkoutSchema.safeParse({ ...base, terms: false }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, gstin: "33ABCDE1234F1Z5" }).success).toBe(true);
    expect(checkoutSchema.safeParse({ ...base, gstin: "BAD" }).success).toBe(false);
  });
});

describe("parsePageBody", () => {
  it("turns headings, paragraphs and lists into blocks without HTML", () => {
    expect(parsePageBody("## Title\n\nFirst line\nsame para\n\n- one\n- two\n\n<b>x</b>")).toEqual([
      { type: "h2", text: "Title" },
      { type: "p", text: "First line same para" },
      { type: "li", text: "one" },
      { type: "li", text: "two" },
      { type: "p", text: "<b>x</b>" },
    ]);
  });
});
