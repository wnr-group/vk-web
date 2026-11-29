import { beforeAll, describe, expect, it } from "vitest";
import {
  LONG_SESSION_SECONDS,
  SHORT_SESSION_SECONDS,
  sessionMaxAge,
  signSession,
  verifySession,
} from "@/lib/auth/jwt";

beforeAll(() => {
  process.env.AUTH_SECRET = "unit-test-secret-that-is-long-enough-123";
});

describe("login sessions", () => {
  it("keeps a ticked login for a week and an unticked one for 20 minutes", () => {
    expect(sessionMaxAge(true)).toBe(LONG_SESSION_SECONDS);
    expect(LONG_SESSION_SECONDS).toBe(7 * 24 * 60 * 60);
    expect(sessionMaxAge(false)).toBe(SHORT_SESSION_SECONDS);
    expect(SHORT_SESSION_SECONDS).toBe(20 * 60);
  });

  it("remembers the choice inside the signed token and keeps staff and buyer apart", async () => {
    const token = await signSession("buyer", { sub: "b1", v: 2, role: "BUYER" }, false);
    expect(await verifySession("buyer", token)).toMatchObject({
      sub: "b1",
      v: 2,
      role: "BUYER",
      remember: false,
    });
    expect(await verifySession("staff", token)).toBeNull();
    const long = await signSession("staff", { sub: "s1", v: 0, role: "ADMIN" }, true);
    expect((await verifySession("staff", long))?.remember).toBe(true);
    expect(await verifySession("staff", `${long}x`)).toBeNull();
  });
});
