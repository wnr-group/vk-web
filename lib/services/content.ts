import "server-only";
import type { BannerPlacement, FaqPage } from "@prisma/client";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/db";
import { mediaUrl } from "@/lib/media";

export type BannerView = {
  id: string;
  title: string;
  subtitle: string | null;
  highlight: string | null;
  imageUrl: string | null;
  videoUrl: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
};

export async function getBanners(placement: BannerPlacement): Promise<BannerView[]> {
  "use cache";
  cacheTag("banners");
  cacheLife("minutes");
  const now = new Date();
  const rows = await prisma.banner.findMany({
    where: {
      placement,
      isActive: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
      ],
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((b) => ({
    id: b.id,
    title: b.title,
    subtitle: b.subtitle,
    highlight: b.highlight,
    imageUrl: mediaUrl(b.imageKey),
    videoUrl: mediaUrl(b.videoKey),
    ctaLabel: b.ctaLabel,
    ctaHref: b.ctaHref,
  }));
}

export async function getFaqs(page: FaqPage) {
  "use cache";
  cacheTag("faqs");
  cacheLife("hours");
  return prisma.faq.findMany({
    where: { page, isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true, question: true, answer: true },
  });
}
