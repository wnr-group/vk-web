import { NextResponse, type NextRequest } from "next/server";
import {
  cookieOptions,
  RENEW_AFTER_SECONDS,
  SESSION_COOKIES,
  signSession,
  verifySession,
  type SessionKind,
} from "@/lib/auth/jwt";

const KINDS: SessionKind[] = ["staff", "buyer"];

function needsStaffLogin(request: NextRequest) {
  const path = request.nextUrl.pathname;
  return (
    (path.startsWith("/admin") || path.startsWith("/work")) &&
    !request.cookies.has(SESSION_COOKIES.staff)
  );
}

export async function proxy(request: NextRequest) {
  if (needsStaffLogin(request)) {
    const url = request.nextUrl.clone();
    url.pathname = "/staff/login";
    url.search = `?next=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();
  const now = Math.floor(Date.now() / 1000);
  for (const kind of KINDS) {
    const name = SESSION_COOKIES[kind];
    const session = await verifySession(kind, request.cookies.get(name)?.value);
    if (!session || session.remember || now - session.issuedAt < RENEW_AFTER_SECONDS) continue;
    const token = await signSession(
      kind,
      { sub: session.sub, v: session.v, role: session.role },
      false,
    );
    response.cookies.set(name, token, cookieOptions(false));
  }
  return response;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/work/:path*",
    "/staff/:path*",
    "/wholesale/:path*",
    "/quotes/:path*",
    "/orders/:path*",
    "/api/files/:path*",
    "/api/admin/:path*",
  ],
};
