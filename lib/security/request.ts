import "server-only";
import { headers } from "next/headers";
import { configuredSiteUrl } from "@/lib/site-url";

export async function clientIp() {
  const h = await headers();
  const first = (value: string | null) => value?.split(",")[0]?.trim() || null;
  return (
    first(h.get("x-vercel-forwarded-for")) ??
    first(h.get("x-real-ip")) ??
    first(h.get("x-forwarded-for")) ??
    "unknown"
  );
}

export async function siteOrigin() {
  const configured = configuredSiteUrl();
  if (configured) return configured;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}
