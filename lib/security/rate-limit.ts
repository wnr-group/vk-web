import "server-only";
import { prisma } from "@/lib/db";

export type RateLimitRule = { name: string; limit: number; windowSeconds: number };

export const RULES = {
  enquiry: { name: "enquiry", limit: 5, windowSeconds: 600 },
  newsletter: { name: "newsletter", limit: 5, windowSeconds: 600 },
  login: { name: "login", limit: 20, windowSeconds: 600 },
  passwordReset: { name: "password-reset", limit: 3, windowSeconds: 3600 },
  freeOrder: { name: "free-order", limit: 5, windowSeconds: 600 },
  orderUpload: { name: "order-upload", limit: 30, windowSeconds: 600 },
  linkResend: { name: "link-resend", limit: 5, windowSeconds: 3600 },
  linkResendOrder: { name: "link-resend-order", limit: 3, windowSeconds: 3600 },
  checkout: { name: "checkout", limit: 20, windowSeconds: 600 },
  buyerRegister: { name: "buyer-register", limit: 5, windowSeconds: 3600 },
} satisfies Record<string, RateLimitRule>;

export async function hitRateLimit(rule: RateLimitRule, subject: string) {
  const windowMs = rule.windowSeconds * 1000;
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs);
  const key = `${rule.name}:${subject}`;
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO rate_limits (key, window_start, count) VALUES (${key}, ${windowStart}, 1)
    ON CONFLICT (key, window_start) DO UPDATE SET count = rate_limits.count + 1
    RETURNING count`;
  if (Math.random() < 0.02) {
    await prisma.rateLimit.deleteMany({
      where: { windowStart: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    });
  }
  return { allowed: Number(rows[0]?.count ?? 0) <= rule.limit };
}
