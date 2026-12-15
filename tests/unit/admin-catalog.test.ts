import { describe, expect, it } from "vitest";
import { sniffImage } from "@/lib/files";
import { formatRupees, parseRupees } from "@/lib/format";
import { isValidSlug, slugify } from "@/lib/slug";
import { productSchema } from "@/lib/validation/product";

const baseProduct = {
  name: "Floral Wall Panel",
  slug: "",
  categoryId: "cat_1",
  sku: "",
  summary: "",
  description: "",
  specs: [],
  images: [],
  videoKey: "",
  tagIds: [],
  filterValues: [],
  status: "PUBLISHED",
  isFeatured: false,
  inCatalogue: true,
  inWholesale: false,
  inFurnished: false,
  inSemiFurnished: false,
  catalogPriceFrom: "",
  catalogPriceUnit: "",
  catalogPriceIsFrom: false,
  moq: "",
  moqUnit: "",
  furnishedPriceMode: null,
  furnishedPrice: "",
  stock: "",
  shippingNote: "",
  dispatchDays: "",
  semiBasePrice: "",
  semiPolishPrice: "",
  semiPolishExtraDays: "",
  hsnCode: "",
  gstRatePct: "",
  weightKg: "",
};

describe("slugify", () => {
  it("makes clean web addresses", () => {
    expect(slugify('Lord Ganesha – Hand-carved Teak, 18"')).toBe(
      "lord-ganesha-hand-carved-teak-18",
    );
    expect(slugify("Doors & Panels")).toBe("doors-and-panels");
    expect(slugify("  ---  ")).toBe("");
    expect(isValidSlug("bwp-marine-18mm")).toBe(true);
    expect(isValidSlug("Bad Slug")).toBe(false);
  });
});

describe("parseRupees", () => {
  it("keeps displayed fractional prices consistent with the amount charged", () => {
    expect(formatRupees(9_950)).toBe("₹99.50");
    expect(formatRupees(10_000)).toBe("₹100");
  });

  it("rejects prices that exceed the database's paise limit", () => {
    expect(parseRupees("21474836.47")).toBe(2_147_483_647);
    expect(parseRupees("21474836.48")).toBe("invalid");
  });

  it("accepts Indian formatted amounts and stores paise", () => {
    expect(parseRupees("1,45,000")).toBe(14_500_000);
    expect(parseRupees("₹ 38,500")).toBe(3_850_000);
    expect(parseRupees("950.50")).toBe(95_050);
    expect(parseRupees("")).toBeNull();
    expect(parseRupees("abc")).toBe("invalid");
    expect(parseRupees("12.345")).toBe("invalid");
  });
});

describe("productSchema", () => {
  it("accepts a minimal catalogue product", () => {
    expect(productSchema.safeParse(baseProduct).success).toBe(true);
  });

  it("requires a fixed price when Furnished is fixed", () => {
    const result = productSchema.safeParse({
      ...baseProduct,
      inFurnished: true,
      furnishedPriceMode: "FIXED",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.path.join("."))).toContain("furnishedPrice");
  });

  it("requires base and polishing prices for Semi-Furnished", () => {
    const result = productSchema.safeParse({ ...baseProduct, inSemiFurnished: true });
    expect(result.error?.issues.map((i) => i.path.join("."))).toEqual(
      expect.arrayContaining(["semiBasePrice", "semiPolishPrice"]),
    );
  });

  it("refuses a published product that shows nowhere", () => {
    const result = productSchema.safeParse({ ...baseProduct, inCatalogue: false });
    expect(result.success).toBe(false);
    expect(
      productSchema.safeParse({ ...baseProduct, inCatalogue: false, status: "HIDDEN" }).success,
    ).toBe(true);
  });

  it("converts prices to paise and validates HSN", () => {
    const parsed = productSchema.parse({
      ...baseProduct,
      inFurnished: true,
      furnishedPriceMode: "FIXED",
      furnishedPrice: "12,000",
      hsnCode: "4420",
    });
    expect(parsed.furnishedPrice).toBe(1_200_000);
    expect(productSchema.safeParse({ ...baseProduct, hsnCode: "12" }).success).toBe(false);
  });
});

describe("sniffImage", () => {
  it("recognises images by their first bytes, not their name", () => {
    expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.ext).toBe("jpg");
    expect(sniffImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]))?.ext).toBe("png");
    expect(sniffImage(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))?.ext).toBe("webp");
    expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });
});

describe("product video", () => {
  const videoKey = "banners/0b0e8a52-5f0c-4c5e-9a53-1f3b5a1d2c3e.mp4";

  it("is optional and accepts an uploaded MP4", () => {
    expect(productSchema.parse(baseProduct).videoKey).toBeNull();
    expect(productSchema.parse({ ...baseProduct, videoKey }).videoKey).toBe(videoKey);
  });

  it("rejects keys that did not come from the video upload", () => {
    for (const bad of ["site/hero-v3.mp4", "banners/../x.mp4", "https://example.com/a.mp4"])
      expect(productSchema.safeParse({ ...baseProduct, videoKey: bad }).success).toBe(false);
  });
});
