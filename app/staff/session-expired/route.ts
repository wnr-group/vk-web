import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAMES } from "@/lib/auth/session";

export function GET() {
  const response = new NextResponse(null, {
    status: 307,
    headers: { Location: "/staff/login?expired=1", "Cache-Control": "no-store" },
  });
  response.cookies.delete(SESSION_COOKIE_NAMES.staff);
  return response;
}
