import { jwtVerify, SignJWT } from "jose";

export type SessionKind = "staff" | "buyer";

export const SESSION_COOKIES: Record<SessionKind, string> = {
  staff: "vk_staff",
  buyer: "vk_buyer",
};

export const SHORT_SESSION_SECONDS = 20 * 60;
export const LONG_SESSION_SECONDS = 7 * 24 * 60 * 60;
export const RENEW_AFTER_SECONDS = 60;

export type SessionPayload = { sub: string; v: number; role: string };
export type VerifiedSession = SessionPayload & { remember: boolean; issuedAt: number };

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32)
    throw new Error("AUTH_SECRET must be set to at least 32 characters. See .env.example.");
  return new TextEncoder().encode(value);
}

export function sessionMaxAge(remember: boolean) {
  return remember ? LONG_SESSION_SECONDS : SHORT_SESSION_SECONDS;
}

export function signSession(kind: SessionKind, payload: SessionPayload, remember: boolean) {
  return new SignJWT({ v: payload.v, role: payload.role, r: remember })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setAudience(kind)
    .setIssuedAt()
    .setExpirationTime(`${sessionMaxAge(remember)}s`)
    .sign(secret());
}

export async function verifySession(
  kind: SessionKind,
  token: string | undefined,
): Promise<VerifiedSession | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: kind, algorithms: ["HS256"] });
    if (!payload.sub || typeof payload.v !== "number" || typeof payload.role !== "string")
      return null;
    return {
      sub: payload.sub,
      v: payload.v,
      role: payload.role,
      remember: payload.r === true,
      issuedAt: payload.iat ?? 0,
    };
  } catch {
    return null;
  }
}

export function cookieOptions(remember: boolean) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.COOKIE_SECURE
      ? process.env.COOKIE_SECURE === "true"
      : process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionMaxAge(remember),
  };
}
