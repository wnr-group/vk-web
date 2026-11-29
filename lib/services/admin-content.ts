import "server-only";
import type { BannerPlacement, FaqPage, Prisma } from "@prisma/client";
import { updateTag } from "next/cache";
import { prisma } from "@/lib/db";
import { mediaUrl } from "@/lib/media";
import { BUCKETS, removeFiles } from "@/lib/storage";
import { recordAudit } from "./audit";

export async function saveSetting(key: string, value: Prisma.InputJsonValue, actorId: string) {
  const before = await prisma.setting.findUnique({ where: { key } });
  await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  await recordAudit({
    actorType: "STAFF",
    actorId,
    entity: "setting",
    entityId: key,
    action: "saved",
    before: (before?.value ?? undefined) as Prisma.InputJsonValue | undefined,
    after: value,
  });
  updateTag("settings");
  if (key === "freeOrder")
    await recordAudit({
      actorType: "STAFF",
      actorId,
      entity: "pricing",
      entityId: "freeOrder",
      action: "saved",
      after: value,
    });
}

export async function readSetting<T>(key: string): Promise<T | null> {
  const row = await prisma.setting.findUnique({ where: { key } });
  return (row?.value as T | undefined) ?? null;
}

export async function listAdminBanners(placement: BannerPlacement) {
  const rows = await prisma.banner.findMany({
    where: { placement },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((b) => ({ ...b, imageUrl: mediaUrl(b.imageKey) }));
}

export type BannerInput = {
  placement: BannerPlacement;
  title: string;
  subtitle: string | null;
  highlight: string | null;
  imageKey: string | null;
  videoKey: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  isActive: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
};

async function removeIfUnused(key: string | null | undefined) {
  if (!key) return;
  const [banners, settings, products] = await Promise.all([
    prisma.banner.count({ where: { OR: [{ imageKey: key }, { videoKey: key }] } }),
    prisma.setting.findMany({ where: { key: "site.images" } }),
    prisma.productImage.count({ where: { storageKey: key } }),
  ]);
  const inSettings = settings.some((s) => JSON.stringify(s.value).includes(`"${key}"`));
  if (!banners && !products && !inSettings)
    await removeFiles(BUCKETS.media, [key]).catch((e) => console.error("cleanup failed", e));
}

export async function saveBanner(id: string | null, input: BannerInput, actorId: string) {
  const before = id ? await prisma.banner.findUnique({ where: { id } }) : null;
  const banner = id
    ? await prisma.banner.update({ where: { id }, data: input })
    : await prisma.banner.create({
        data: {
          ...input,
          sortOrder:
            ((
              await prisma.banner.aggregate({
                where: { placement: input.placement },
                _max: { sortOrder: true },
              })
            )._max.sortOrder ?? -1) + 1,
        },
      });
  await recordAudit({
    actorType: "STAFF",
    actorId,
    entity: "banner",
    entityId: banner.id,
    action: id ? "updated" : "created",
    after: { title: banner.title, placement: banner.placement, videoKey: banner.videoKey },
  });
  if (before?.imageKey && before.imageKey !== banner.imageKey)
    await removeIfUnused(before.imageKey);
  if (before?.videoKey && before.videoKey !== banner.videoKey)
    await removeIfUnused(before.videoKey);
  updateTag("banners");
  return banner;
}

export async function deleteBanner(id: string, actorId: string) {
  const banner = await prisma.banner.delete({ where: { id } });
  await recordAudit({
    actorType: "STAFF",
    actorId,
    entity: "banner",
    entityId: id,
    action: "deleted",
    before: { title: banner.title, placement: banner.placement, imageKey: banner.imageKey },
  });
  await removeIfUnused(banner.imageKey);
  updateTag("banners");
}

async function recordMove(
  entity: string,
  id: string,
  before: { id: string }[],
  after: { id: string }[],
  actorId: string,
) {
  await recordAudit({
    actorType: "STAFF",
    actorId,
    entity,
    entityId: id,
    action: "moved",
    before: { position: before.findIndex((x) => x.id === id) + 1 },
    after: { position: after.findIndex((x) => x.id === id) + 1 },
  });
}

async function reorder<T extends { id: string }>(list: T[], id: string, direction: -1 | 1) {
  const index = list.findIndex((x) => x.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= list.length) return null;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export async function moveBanner(id: string, direction: -1 | 1, actorId: string) {
  const banner = await prisma.banner.findUniqueOrThrow({
    where: { id },
    select: { placement: true },
  });
  const list = await prisma.banner.findMany({
    where: { placement: banner.placement },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  const next = await reorder(list, id, direction);
  if (!next) return;
  await prisma.$transaction(
    next.map((b, i) => prisma.banner.update({ where: { id: b.id }, data: { sortOrder: i } })),
  );
  await recordMove("banner", id, list, next, actorId);
  updateTag("banners");
}

export async function listAdminFaqs(page: FaqPage) {
  return prisma.faq.findMany({
    where: { page },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
}

export async function saveFaq(
  id: string | null,
  input: { page: FaqPage; question: string; answer: string; isActive: boolean },
  actorId: string,
) {
  const faq = id
    ? await prisma.faq.update({ where: { id }, data: input })
    : await prisma.faq.create({
        data: {
          ...input,
          sortOrder:
            ((
              await prisma.faq.aggregate({ where: { page: input.page }, _max: { sortOrder: true } })
            )._max.sortOrder ?? -1) + 1,
        },
      });
  await recordAudit({
    actorType: "STAFF",
    actorId,
    entity: "faq",
    entityId: faq.id,
    action: id ? "updated" : "created",
    after: { question: faq.question },
  });
  updateTag("faqs");
}

export async function deleteFaq(id: string, actorId: string) {
  const faq = await prisma.faq.delete({ where: { id } });
  await recordAudit({
    actorType: "STAFF",
    actorId,
    entity: "faq",
    entityId: id,
    action: "deleted",
    before: { page: faq.page, question: faq.question, answer: faq.answer },
  });
  updateTag("faqs");
}

export async function moveFaq(id: string, direction: -1 | 1, actorId: string) {
  const faq = await prisma.faq.findUniqueOrThrow({ where: { id }, select: { page: true } });
  const list = await prisma.faq.findMany({
    where: { page: faq.page },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  const next = await reorder(list, id, direction);
  if (!next) return;
  await prisma.$transaction(
    next.map((f, i) => prisma.faq.update({ where: { id: f.id }, data: { sortOrder: i } })),
  );
  await recordMove("faq", id, list, next, actorId);
  updateTag("faqs");
}

export async function saveSiteImage(slot: string, key: string | null, actorId: string) {
  const current = (await readSetting<Record<string, string>>("site.images")) ?? {};
  const previous = current[slot];
  const next = { ...current };
  if (key) next[slot] = key;
  else delete next[slot];
  await saveSetting("site.images", next, actorId);
  if (previous && previous !== key) await removeIfUnused(previous);
}
