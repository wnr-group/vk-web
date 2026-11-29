import { describe, expect, it } from "vitest";
import { afterFailedLogin, isLocked, LOCK_MINUTES, MAX_FAILED_LOGINS } from "@/lib/auth/lockout";
import { buyerRegisterSchema, quoteSubmitSchema } from "@/lib/validation/wholesale";
import { isBelowMoq, loginBlockFor, quoteSummary } from "@/lib/wholesale";

describe("login lockout", () => {
  it("counts failures and locks on the fifth", () => {
    const now = new Date("2026-11-30T10:00:00Z");
    expect(afterFailedLogin(0, now)).toEqual({ locked: false, data: { failedLoginCount: 1 } });
    const locked = afterFailedLogin(MAX_FAILED_LOGINS - 1, now);
    expect(locked.locked).toBe(true);
    expect(locked.data).toEqual({
      failedLoginCount: 0,
      lockedUntil: new Date(now.getTime() + LOCK_MINUTES * 60_000),
    });
  });
  it("is locked only until the time passes", () => {
    const now = new Date("2026-11-30T10:00:00Z");
    expect(isLocked(new Date("2026-11-30T10:05:00Z"), now)).toBe(true);
    expect(isLocked(new Date("2026-11-30T09:59:00Z"), now)).toBe(false);
    expect(isLocked(null, now)).toBe(false);
  });
});

describe("buyer status gating", () => {
  it("lets only approved buyers in and explains the rest", () => {
    expect(loginBlockFor("APPROVED")).toBeNull();
    expect(loginBlockFor("PENDING")).toBe("pending");
    expect(loginBlockFor("ON_HOLD")).toBe("hold");
    expect(loginBlockFor("DEACTIVATED")).toBe("hold");
    expect(loginBlockFor("REJECTED")).toBe("hold");
  });
});

describe("registration", () => {
  const base = {
    businessName: "Sri Ganesh Interiors",
    businessType: "INTERIOR_FIRM",
    gstin: "",
    cityState: "Coimbatore, Tamil Nadu",
    address: "",
    interests: ["plywood"],
    contactName: "Ganesh M",
    mobile: "94430 11872",
    email: "Orders@Example.com",
    password: "long-enough",
    note: "",
    terms: true,
  };
  it("normalises mobile and email and accepts an empty GSTIN", () => {
    const parsed = buyerRegisterSchema.parse(base);
    expect(parsed.mobile).toBe("+919443011872");
    expect(parsed.email).toBe("orders@example.com");
    expect(parsed.gstin).toBeNull();
  });
  it("rejects a bad GSTIN, short password and missing terms", () => {
    expect(buyerRegisterSchema.safeParse({ ...base, gstin: "33ABC" }).success).toBe(false);
    expect(buyerRegisterSchema.safeParse({ ...base, password: "short" }).success).toBe(false);
    expect(buyerRegisterSchema.safeParse({ ...base, terms: false }).success).toBe(false);
  });
});

describe("quote requests", () => {
  it("summarises products for lists", () => {
    expect(quoteSummary(["BWP Marine Plywood 18 mm", "Floral Pooja Door Panel"])).toBe(
      "2 products · bwp marine plywood 18 mm, floral pooja door panel",
    );
    expect(quoteSummary(["A", "B", "C", "D"])).toBe("4 products · a, b, c…");
  });
  it("flags quantities below the MOQ without blocking them", () => {
    expect(isBelowMoq(40, 50)).toBe(true);
    expect(isBelowMoq(50, 50)).toBe(false);
    expect(isBelowMoq(1, null)).toBe(false);
  });
  it("refuses a required-by date in the past", () => {
    const base = { lines: [], note: "", deliveryLocation: "", replyChannel: "EMAIL", files: "" };
    expect(quoteSubmitSchema.safeParse({ ...base, requiredBy: "2020-01-01" }).success).toBe(false);
    expect(quoteSubmitSchema.safeParse({ ...base, requiredBy: "2099-01-01" }).success).toBe(true);
    expect(quoteSubmitSchema.safeParse({ ...base, requiredBy: "" }).success).toBe(true);
  });
});
