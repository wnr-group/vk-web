import "server-only";
import { catalogueImageKey, HOME_DEITIES } from "@/lib/design-media";
import { prisma } from "@/lib/db";
import { BUCKETS, removeFiles } from "@/lib/storage";

export async function removeUnusedMedia(keys: (string | null | undefined)[]) {
  const reserved = new Set(HOME_DEITIES.map((d) => catalogueImageKey(d.piece, 1)));
  const candidates = [...new Set(keys.filter((k): k is string => Boolean(k) && !reserved.has(k!)))];
  if (candidates.length === 0) return;
  const [banners, products, productVideos, stories, categories, settings] = await Promise.all([
    prisma.banner.findMany({
      where: { OR: [{ imageKey: { in: candidates } }, { videoKey: { in: candidates } }] },
      select: { imageKey: true, videoKey: true },
    }),
    prisma.productImage.findMany({
      where: { storageKey: { in: candidates } },
      select: { storageKey: true },
    }),
    prisma.product.findMany({
      where: { videoKey: { in: candidates } },
      select: { videoKey: true },
    }),
    prisma.story.findMany({
      where: { coverKey: { in: candidates } },
      select: { coverKey: true },
    }),
    prisma.category.findMany({
      where: { imageKey: { in: candidates } },
      select: { imageKey: true },
    }),
    prisma.setting.findMany({ where: { key: "site.images" }, select: { value: true } }),
  ]);
  const used = new Set<string>(
    [
      ...banners.flatMap((b) => [b.imageKey, b.videoKey]),
      ...products.map((p) => p.storageKey),
      ...productVideos.map((p) => p.videoKey),
      ...stories.map((s) => s.coverKey),
      ...categories.map((c) => c.imageKey),
    ].filter((k): k is string => Boolean(k)),
  );
  const settingsText = settings.map((s) => JSON.stringify(s.value)).join(" ");
  const removable = candidates.filter((k) => !used.has(k) && !settingsText.includes(`"${k}"`));
  if (removable.length)
    await removeFiles(BUCKETS.media, removable).catch((error) =>
      console.error("media cleanup failed", error),
    );
}
