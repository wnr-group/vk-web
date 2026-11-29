import "server-only";
import { cookies } from "next/headers";
import {
  cookieOptions,
  SESSION_COOKIES,
  signSession,
  verifySession,
  type SessionKind,
  type SessionPayload,
} from "./jwt";

export type { SessionKind, SessionPayload } from "./jwt";

export async function createSession(kind: SessionKind, payload: SessionPayload, remember = false) {
  const token = await signSession(kind, payload, remember);
  (await cookies()).set(SESSION_COOKIES[kind], token, cookieOptions(remember));
}

export async function readSession(kind: SessionKind): Promise<SessionPayload | null> {
  const session = await verifySession(kind, (await cookies()).get(SESSION_COOKIES[kind])?.value);
  return session ? { sub: session.sub, v: session.v, role: session.role } : null;
}

export async function sessionRemembered(kind: SessionKind) {
  const session = await verifySession(kind, (await cookies()).get(SESSION_COOKIES[kind])?.value);
  return session?.remember ?? false;
}

export async function clearSession(kind: SessionKind) {
  (await cookies()).delete(SESSION_COOKIES[kind]);
}

export const SESSION_COOKIE_NAMES = SESSION_COOKIES;
