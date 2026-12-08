import { describe, expect, it } from "vitest";
import { sniffOrderFile } from "@/lib/files";
import { parseOrderFilters, orderFilterQuery } from "@/lib/order-filters";
import {
  balanceDue,
  buildTimeline,
  checkStatusChange,
  formatSize,
  isOverdue,
  maskEmail,
  phonesMatch,
  splitCityPin,
} from "@/lib/orders";
import { isTrackingTokenShape, newTrackingToken } from "@/lib/token";
import { adminOrderSchema, freeOrderSchema } from "@/lib/validation/order";
import { dateField } from "@/lib/validation/fields";

describe("order status changes", () => {
  it("allows moving forward and back between stages", () => {
    expect(checkStatusChange("RECEIVED", "IN_PRODUCTION").ok).toBe(true);
    expect(checkStatusChange("SHIPPED", "READY_TO_SHIP").ok).toBe(true);
  });

  it("locks delivered orders except a step back to Shipped", () => {
    expect(checkStatusChange("DELIVERED", "SHIPPED").ok).toBe(true);
    expect(checkStatusChange("DELIVERED", "RECEIVED").ok).toBe(false);
    expect(checkStatusChange("DELIVERED", "IN_PRODUCTION").ok).toBe(false);
    expect(checkStatusChange("CANCELLED", "RECEIVED").ok).toBe(false);
  });

  it("blocks no-op, cancelled and direct-cancel changes", () => {
    expect(checkStatusChange("CONFIRMED", "CONFIRMED").ok).toBe(false);
    expect(checkStatusChange("CANCELLED", "CONFIRMED").ok).toBe(false);
    expect(checkStatusChange("CONFIRMED", "CANCELLED").ok).toBe(false);
  });
});

describe("money and dates", () => {
  it.each(["Infinity", "1e100", "2.5"])("handles an invalid page number %s", (page) => {
    expect(parseOrderFilters({ page }).page).toBe(1);
  });

  it("rejects impossible dates without moving an order's deadline into another month", () => {
    expect(dateField.safeParse("2026-02-29").success).toBe(false);
    expect(parseOrderFilters({ from: "2026-02-31" }).from).toBeUndefined();
    expect(dateField.parse("2028-02-29")?.toISOString()).toBe("2028-02-29T00:00:00.000Z");
  });

  it("computes the balance due", () => {
    expect(balanceDue(18_500_000, 9_000_000)).toBe(9_500_000);
    expect(balanceDue(100, 500)).toBe(0);
    expect(balanceDue(null, 0)).toBeNull();
  });

  it("flags overdue open orders only", () => {
    const now = new Date("2026-11-29T10:00:00Z");
    const past = new Date("2026-11-27T00:00:00Z");
    expect(isOverdue(past, "IN_PRODUCTION", now)).toBe(true);
    expect(isOverdue(past, "DELIVERED", now)).toBe(false);
    expect(isOverdue(new Date("2026-11-29T00:00:00Z"), "CONFIRMED", now)).toBe(false);
    expect(isOverdue(null, "CONFIRMED", now)).toBe(false);
  });
});

describe("formatting helpers", () => {
  it("formats sizes from dimensions or free text", () => {
    expect(formatSize({ width: "36", height: "84.00", depth: "1.5", sizeUnit: "inches" })).toBe(
      "36 × 84 × 1.5 in",
    );
    expect(formatSize({ sizeText: "30 × 10 in" })).toBe("30 × 10 in");
    expect(formatSize({})).toBeNull();
  });

  it("splits city and PIN", () => {
    expect(splitCityPin("Chennai 600113")).toEqual({ city: "Chennai", pin: "600113" });
    expect(splitCityPin("Salem, 636007")).toEqual({ city: "Salem", pin: "636007" });
    expect(splitCityPin("Madurai")).toEqual({ city: "Madurai", pin: null });
  });

  it("matches phones in any common format", () => {
    expect(phonesMatch("+919840012321", "98400 12321")).toBe(true);
    expect(phonesMatch("+919840012321", "098400-12321")).toBe(true);
    expect(phonesMatch("+919840012321", "9840012322")).toBe(false);
    expect(phonesMatch("+919840012321", "12345")).toBe(false);
  });

  it("masks emails", () => {
    expect(maskEmail("lakshmi.r@gmail.com")).toBe("lak•••@gmail.com");
  });
});

describe("tracking tokens", () => {
  it("are long, url-safe and unique", () => {
    const a = newTrackingToken();
    const b = newTrackingToken();
    expect(a).toHaveLength(32);
    expect(a).not.toBe(b);
    expect(isTrackingTokenShape(a)).toBe(true);
    expect(isTrackingTokenShape("../etc/passwd")).toBe(false);
  });
});

describe("timeline", () => {
  it("marks done, current and pending stages with dates", () => {
    const created = new Date("2026-11-16T05:50:00Z");
    const confirmed = new Date("2026-11-17T09:35:00Z");
    const timeline = buildTimeline(
      "IN_PRODUCTION",
      [
        { type: "CREATED", toStatus: "RECEIVED", createdAt: created },
        { type: "STATUS_CHANGED", toStatus: "CONFIRMED", createdAt: confirmed },
      ],
      created,
    );
    expect(timeline.map((s) => s.state)).toEqual([
      "done",
      "done",
      "current",
      "pending",
      "pending",
      "pending",
    ]);
    expect(timeline[1].date).toEqual(confirmed);
    expect(timeline[2].date).toBeNull();
    expect(timeline[3].date).toBeNull();
  });
});

describe("order files", () => {
  it("accepts JPG, PNG and PDF by content", () => {
    expect(sniffOrderFile(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.ext).toBe("jpg");
    expect(sniffOrderFile(new TextEncoder().encode("%PDF-1.7"))?.ext).toBe("pdf");
    expect(sniffOrderFile(new TextEncoder().encode("GIF89a"))).toBeNull();
  });
});

const freeOrder = {
  itemType: "Door",
  description: "Pooja room double door with lotus carving",
  width: "36",
  height: "84",
  depth: "",
  sizeUnit: "inches",
  quantity: "1",
  wood: "Teak",
  finish: "Fully polished",
  files: JSON.stringify([
    { key: "orders/0b9b1f0e-8a52-4d0e-9f7e-0c6c1d2e3f4a.jpg", name: "door.jpg" },
  ]),
  name: "Lakshmi R",
  phone: "98400 12321",
  email: "",
  cityPin: "Chennai 600113",
  neededBy: "2026-12-05",
  budget: "",
  whatsappOptIn: true,
};

describe("free order form", () => {
  it("parses a complete request", () => {
    const parsed = freeOrderSchema.parse(freeOrder);
    expect(parsed.phone).toBe("+919840012321");
    expect(parsed.width).toBe(36);
    expect(parsed.depth).toBeNull();
    expect(parsed.files).toHaveLength(1);
    expect(parsed.neededBy?.toISOString()).toBe("2026-12-05T00:00:00.000Z");
  });

  it("rejects foreign file keys, too many files and short descriptions", () => {
    expect(
      freeOrderSchema.safeParse({
        ...freeOrder,
        files: JSON.stringify([{ key: "products/x.jpg", name: "x" }]),
      }).success,
    ).toBe(false);
    const six = Array.from({ length: 6 }, (_, i) => ({
      key: `orders/0b9b1f0e-8a52-4d0e-9f7e-0c6c1d2e3f4${i}.png`,
      name: `${i}.png`,
    }));
    expect(freeOrderSchema.safeParse({ ...freeOrder, files: JSON.stringify(six) }).success).toBe(
      false,
    );
    expect(freeOrderSchema.safeParse({ ...freeOrder, description: "door" }).success).toBe(false);
  });
});

describe("admin order form", () => {
  const base = {
    phone: "9962044518",
    name: "Vasanth Kumar",
    email: "",
    cityPin: "Salem 636007",
    source: "PHONE",
    category: "FREE",
    description: "Carved teak name board",
    sizeText: "30 × 10 in",
    productId: "",
    polish: "",
    quantity: "1",
    quotedPrice: "6,500",
    advanceReceived: "3,000",
    status: "CONFIRMED",
    promisedReadyDate: "",
    files: "[]",
    shareLink: true,
    enquiryRef: "",
  };

  it("parses rupee amounts into paise", () => {
    const parsed = adminOrderSchema.parse(base);
    expect(parsed.quotedPrice).toBe(650_000);
    expect(parsed.advanceReceived).toBe(300_000);
  });

  it("needs a product for catalogue orders and a sane advance", () => {
    expect(adminOrderSchema.safeParse({ ...base, category: "FURNISHED" }).success).toBe(false);
    expect(adminOrderSchema.safeParse({ ...base, advanceReceived: "9,000" }).success).toBe(false);
  });
});

describe("order list filters", () => {
  it("keeps only known values and round-trips to a query", () => {
    const f = parseOrderFilters({
      status: "SHIPPED",
      category: "FREE",
      payment: "BOGUS",
      range: "7d",
      q: "Lakshmi",
      page: "2",
    });
    expect(f).toEqual({
      status: "SHIPPED",
      q: "Lakshmi",
      category: "FREE",
      payment: undefined,
      range: "7d",
      page: 2,
    });
    expect(orderFilterQuery({ ...f, page: 1 })).toBe(
      "status=SHIPPED&q=Lakshmi&category=FREE&range=7d",
    );
  });
});
