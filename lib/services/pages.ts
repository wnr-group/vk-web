import "server-only";
import { cacheLife, cacheTag, updateTag } from "next/cache";
import { prisma } from "@/lib/db";
import { LEGAL_PAGES, type LegalSlug } from "@/lib/shop";
import { recordAudit } from "./audit";

export async function getLegalPage(slug: LegalSlug) {
  "use cache";
  cacheTag("pages", `page:${slug}`);
  cacheLife("days");
  const page = await prisma.page.findUnique({
    where: { slug },
    select: { title: true, body: true, updatedAt: true },
  });
  return page ?? { title: LEGAL_PAGES[slug], body: "", updatedAt: null };
}

export async function listLegalPages() {
  const rows = await prisma.page.findMany({
    where: { slug: { in: Object.keys(LEGAL_PAGES) } },
    select: {
      slug: true,
      title: true,
      body: true,
      updatedAt: true,
      updatedBy: { select: { name: true } },
    },
  });
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  return (Object.keys(LEGAL_PAGES) as LegalSlug[]).map((slug) => {
    const row = bySlug.get(slug);
    return {
      slug,
      title: row?.title ?? LEGAL_PAGES[slug],
      body: row?.body ?? "",
      updatedAt: row?.updatedAt ?? null,
      updatedBy: row?.updatedBy?.name ?? null,
    };
  });
}

export async function saveLegalPage(
  slug: LegalSlug,
  input: { title: string; body: string },
  actorId: string,
) {
  const before = await prisma.page.findUnique({
    where: { slug },
    select: { title: true, body: true },
  });
  const page = await prisma.page.upsert({
    where: { slug },
    create: { slug, ...input, updatedById: actorId },
    update: { ...input, updatedById: actorId },
  });
  await recordAudit({
    actorType: "STAFF",
    actorId,
    entity: "page",
    entityId: page.id,
    action: before ? "updated" : "created",
    before: before ?? undefined,
    after: input,
  });
  updateTag(`page:${slug}`);
}
