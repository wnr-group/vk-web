import "server-only";
import { cacheLife, cacheTag, updateTag } from "next/cache";
import { prisma } from "@/lib/db";
import { mediaUrl } from "@/lib/media";
import { recordAudit } from "./audit";
import { removeUnusedMedia } from "./media-cleanup";

export type StoryCard = {
  slug: string;
  title: string;
  label: string;
  excerpt: string;
  coverUrl: string | null;
  publishedAt: Date | null;
};

function label(category: string, minutes: number) {
  return `${category.toUpperCase()} · ${minutes} MIN READ`;
}

export async function listPublishedStories(limit = 50): Promise<StoryCard[]> {
  "use cache";
  cacheTag("stories");
  cacheLife("hours");
  const rows = await prisma.story.findMany({
    where: { isPublished: true },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: limit,
  });
  return rows.map((s) => ({
    slug: s.slug,
    title: s.title,
    label: label(s.category, s.readMinutes),
    excerpt: s.excerpt,
    coverUrl: mediaUrl(s.coverKey),
    publishedAt: s.publishedAt,
  }));
}

export async function getPublishedStory(slug: string) {
  "use cache";
  cacheTag("stories", `story:${slug}`);
  cacheLife("hours");
  const s = await prisma.story.findFirst({ where: { slug, isPublished: true } });
  if (!s) return null;
  return {
    slug: s.slug,
    title: s.title,
    label: label(s.category, s.readMinutes),
    excerpt: s.excerpt,
    body: s.body,
    coverUrl: mediaUrl(s.coverKey),
    publishedAt: s.publishedAt,
    updatedAt: s.updatedAt,
  };
}

export async function listAdminStories() {
  return prisma.story.findMany({
    orderBy: [{ isPublished: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
    include: { updatedBy: { select: { name: true } } },
  });
}

export function getAdminStory(id: string) {
  return prisma.story.findUnique({ where: { id } });
}

export type StoryInput = {
  title: string;
  slug: string;
  category: string;
  readMinutes: number;
  excerpt: string;
  body: string;
  coverKey: string | null;
  isPublished: boolean;
};

export class StorySlugTakenError extends Error {}

export async function saveStory(id: string | null, input: StoryInput, actorId: string) {
  const clash = await prisma.story.findFirst({
    where: { slug: input.slug, ...(id ? { id: { not: id } } : {}) },
    select: { id: true },
  });
  if (clash) throw new StorySlugTakenError("Another story already uses this web address.");
  const before = id ? await prisma.story.findUnique({ where: { id } }) : null;
  const publishedAt = input.isPublished ? (before?.publishedAt ?? new Date()) : before?.publishedAt;
  const data = { ...input, publishedAt: publishedAt ?? null, updatedById: actorId };
  const story = id
    ? await prisma.story.update({ where: { id }, data })
    : await prisma.story.create({ data });
  await recordAudit({
    actorType: "STAFF",
    actorId,
    entity: "story",
    entityId: story.id,
    action: id ? "updated" : "created",
    before: before
      ? { title: before.title, slug: before.slug, isPublished: before.isPublished }
      : undefined,
    after: { title: story.title, slug: story.slug, isPublished: story.isPublished },
  });
  if (before?.coverKey && before.coverKey !== story.coverKey)
    await removeUnusedMedia([before.coverKey]);
  updateTag("stories");
  if (before && before.slug !== story.slug) updateTag(`story:${before.slug}`);
  updateTag(`story:${story.slug}`);
  return story;
}

export async function deleteStory(id: string, actorId: string) {
  const story = await prisma.story.findUnique({ where: { id } });
  if (!story) return;
  if ((await prisma.story.deleteMany({ where: { id } })).count === 0) return;
  await recordAudit({
    actorType: "STAFF",
    actorId,
    entity: "story",
    entityId: id,
    action: "deleted",
    before: { title: story.title, slug: story.slug, coverKey: story.coverKey },
  });
  await removeUnusedMedia([story.coverKey]);
  updateTag("stories");
  updateTag(`story:${story.slug}`);
}
