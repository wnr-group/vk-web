import { describe, expect, it } from "vitest";
import {
  cardCta,
  catalogPriceLabel,
  parseFilterGroups,
  parseSpecs,
  type PricedProduct,
} from "@/lib/catalog";
import { formatRupees, rupeesToPaise } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { defaultSettings, parseSettings } from "@/lib/validation/settings";

const base: PricedProduct = {
  catalogPriceFrom: null,
  catalogPriceUnit: null,
  catalogPriceIsFrom: false,
  inFurnished: false,
  furnishedPriceMode: null,
  furnishedPrice: null,
  inSemiFurnished: false,
  semiBasePrice: null,
};

describe("formatRupees", () => {
  it("formats paise as Indian rupees with lakh grouping", () => {
    expect(formatRupees(14500000)).toBe("₹1,45,000");
    expect(formatRupees(95000)).toBe("₹950");
    expect(rupeesToPaise(38500)).toBe(3850000);
  });
});

describe("catalogPriceLabel", () => {
  it("uses the catalogue price with unit and From", () => {
    expect(
      catalogPriceLabel({ ...base, catalogPriceFrom: 340000, catalogPriceUnit: "sheet" }),
    ).toBe("₹3,400 / sheet");
    expect(
      catalogPriceLabel({ ...base, catalogPriceFrom: 4200000, catalogPriceIsFrom: true }),
    ).toBe("From ₹42,000");
  });

  it("falls back to furnished, then semi-furnished, then on request", () => {
    expect(
      catalogPriceLabel({
        ...base,
        inFurnished: true,
        furnishedPriceMode: "FIXED",
        furnishedPrice: 3850000,
      }),
    ).toBe("₹38,500");
    expect(catalogPriceLabel({ ...base, inSemiFurnished: true, semiBasePrice: 650000 })).toBe(
      "₹6,500",
    );
    expect(catalogPriceLabel(base)).toBe("Price on request");
  });
});

describe("cardCta", () => {
  it("picks the right call to action", () => {
    expect(cardCta({ ...base, catalogPriceFrom: 95000, catalogPriceUnit: "sheet" })).toBe(
      "Enquire now",
    );
    expect(cardCta({ ...base, inFurnished: true, furnishedPriceMode: "QUOTE" })).toBe(
      "Get a quote",
    );
    expect(
      cardCta({ ...base, inFurnished: true, furnishedPriceMode: "FIXED", furnishedPrice: 100 }),
    ).toBe("View details");
    expect(cardCta(base)).toBe("Get a quote");
  });
});

describe("JSON parsing", () => {
  it("keeps only well-formed spec rows and filter groups", () => {
    expect(parseSpecs([{ k: "Wood", v: "Teak" }, { k: 1 }, null])).toEqual([
      { k: "Wood", v: "Teak" },
    ]);
    expect(parseSpecs("nope")).toEqual([]);
    expect(parseFilterGroups([{ name: "Grade", options: ["MR"] }, { name: 3 }])).toEqual([
      { name: "Grade", options: ["MR"] },
    ]);
  });

  it("falls back to default settings for missing or invalid values", () => {
    const parsed = parseSettings({
      stats: { years: "30+", craftsmen: "20", piecesDelivered: "4,000+", wholesalePartners: "50+" },
      contact: { phone: 1 },
    });
    expect(parsed.stats.years).toBe("30+");
    expect(parsed.contact).toEqual(defaultSettings.contact);
    expect(parsed.homeRows).toEqual([]);
  });
});

describe("mediaUrl", () => {
  it("builds an encoded /media link from a storage key", () => {
    expect(mediaUrl("products/lord-ganesha/1.jpg")).toBe("/media/products/lord-ganesha/1.jpg");
    expect(mediaUrl("banners/a b.jpg")).toBe("/media/banners/a%20b.jpg");
    expect(mediaUrl(null)).toBeNull();
  });
});
