import "server-only";
import type { Prisma } from "@prisma/client";
import { parseSpecs } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { fullSizeKey } from "@/lib/design-media";
import { mediaUrl } from "@/lib/media";

export const wholesaleWhere: Prisma.ProductWhereInput = {
  inWholesale: true,
  status: "PUBLISHED",
  archivedAt: null,
  category: { isActive: true },
};

function searchWhere(q?: string): Prisma.ProductWhereInput {
  if (!q) return {};
  return {
    OR: [
      { name: { contains: q, mode: "insensitive" } },
      { summary: { contains: q, mode: "insensitive" } },
      { sku: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ],
  };
}

export function moqLabel(moq: number | null, unit: string | null) {
  if (!moq) return null;
  return `${moq} ${unit || (moq === 1 ? "piece" : "pieces")}`;
}

export async function listWholesaleProducts({ category, q }: { category?: string; q?: string }) {
  const base: Prisma.ProductWhereInput = { AND: [wholesaleWhere, searchWhere(q)] };
  const [rows, grouped, categories] = await Promise.all([
    prisma.product.findMany({
      where: { AND: [base, category ? { category: { slug: category } } : {}] },
      select: {
        id: true,
        slug: true,
        name: true,
        summary: true,
        moq: true,
        moqUnit: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { storageKey: true, alt: true } },
      },
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.product.groupBy({ by: ["categoryId"], where: base, _count: true }),
    prisma.category.findMany({
      where: { isActive: true, products: { some: wholesaleWhere } },
      select: { id: true, slug: true, name: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);
  const counts = new Map(grouped.map((g) => [g.categoryId, g._count]));
  return {
    items: rows.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      spec: p.summary,
      moq: p.moq,
      unit: p.moqUnit,
      moqText: moqLabel(p.moq, p.moqUnit),
      imageUrl: mediaUrl(p.images[0]?.storageKey),
      imageAlt: p.images[0]?.alt || p.name,
    })),
    total: grouped.reduce((n, g) => n + g._count, 0),
    categories: categories.map((c) => ({
      slug: c.slug,
      name: c.name,
      count: counts.get(c.id) ?? 0,
    })),
  };
}

export type WholesaleListItem = Awaited<ReturnType<typeof listWholesaleProducts>>["items"][number];

export async function getWholesaleProduct(slug: string) {
  const p = await prisma.product.findFirst({
    where: { AND: [wholesaleWhere, { slug }] },
    include: {
      category: { select: { name: true, slug: true } },
      images: { orderBy: { sortOrder: "asc" }, select: { storageKey: true, alt: true } },
    },
  });
  if (!p) return null;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    summary: p.summary,
    description: p.description,
    categoryName: p.category.name,
    categorySlug: p.category.slug,
    moq: p.moq,
    unit: p.moqUnit,
    moqText: moqLabel(p.moq, p.moqUnit),
    images: p.images.map((i) => ({
      url: mediaUrl(i.storageKey)!,
      full: mediaUrl(fullSizeKey(i.storageKey))!,
      alt: i.alt || p.name,
    })),
    videoUrl: mediaUrl(p.videoKey),
    specs: parseSpecs(p.specs),
  };
}
