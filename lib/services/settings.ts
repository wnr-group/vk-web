import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/db";
import { mediaUrl } from "@/lib/media";
import {
  parseFreeOrderSettings,
  parseSettings,
  SITE_IMAGE_SLOTS,
  type FreeOrderSettings,
  type SiteImageSlot,
  type SiteSettings,
} from "@/lib/validation/settings";

export type SiteImages = Record<SiteImageSlot, string | null>;

export async function getSiteSettings(): Promise<SiteSettings & { images: SiteImages }> {
  "use cache";
  cacheTag("settings");
  cacheLife("hours");
  const rows = await prisma.setting.findMany();
  const settings = parseSettings(Object.fromEntries(rows.map((r) => [r.key, r.value])));
  const images = Object.fromEntries(
    (Object.keys(SITE_IMAGE_SLOTS) as SiteImageSlot[]).map((slot) => [
      slot,
      mediaUrl(settings.imageKeys[slot]),
    ]),
  ) as SiteImages;
  return { ...settings, images };
}

export async function getFreeOrderSettings(): Promise<FreeOrderSettings> {
  "use cache";
  cacheTag("settings");
  cacheLife("hours");
  const row = await prisma.setting.findUnique({ where: { key: "freeOrder" } });
  return parseFreeOrderSettings(row?.value);
}
