import "server-only";
import type { ChipTone, Prisma } from "@prisma/client";
import { cacheLife, cacheTag } from "next/cache";
import {
  cardCta,
  catalogPriceLabel,
  PAGE_SIZE,
  parseFilterGroups,
  parseSpecs,
  type CardCta,
  type FilterGroup,
  type SortKey,
  type SpecRow,
} from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { formatRupees } from "@/lib/format";
import { fullSizeKey } from "@/lib/design-media";
import { mediaUrl } from "@/lib/media";

export type ProductCardView = {
  id: string;
  slug: string;
  name: string;
  categoryName: string;
  summary: string;
  priceLabel: string;
  imageUrl: string | null;
  hoverImageUrl: string | null;
  imageAlt: string;
  badge: { name: string; tone: ChipTone } | null;
  cta: CardCta;
  /** Selling price in rupees when the piece has a fixed price. */
  price: number | null;
  mrp: number | null;
  soldOut: boolean;
};

export type CategoryView = {
  id: string;
  name: string;
  slug: string;
  count: number;
  filterGroups: FilterGroup[];
};

const cardInclude = {
  category: { select: { name: true } },
  images: { orderBy: { sortOrder: "asc" }, take: 2, select: { storageKey: true, alt: true } },
  tags: {
    where: { tag: { isActive: true, showOnCard: true } },
    select: { tag: { select: { name: true, tone: true, sortOrder: true } } },
  },
} satisfies Prisma.ProductInclude;

type CardRow = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

function toCard(p: CardRow): ProductCardView {
  const badge = p.tags.map((t) => t.tag).sort((a, b) => a.sortOrder - b.sortOrder)[0];
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    categoryName: p.category.name,
    summary: p.summary,
    priceLabel: catalogPriceLabel(p),
    imageUrl: mediaUrl(p.images[0]?.storageKey),
    hoverImageUrl: mediaUrl(p.images[1]?.storageKey),
    imageAlt: p.images[0]?.alt || p.name,
    badge: badge ? { name: badge.name, tone: badge.tone } : null,
    cta: cardCta(p),
    ...pricing(p),
  };
}

function pricing(p: {
  inFurnished: boolean;
  furnishedPriceMode: string | null;
  furnishedPrice: number | null;
  mrp: number | null;
  stock: number | null;
}) {
  const price =
    p.inFurnished && p.furnishedPriceMode === "FIXED" && p.furnishedPrice ? p.furnishedPrice : null;
  return { price, mrp: p.mrp, soldOut: p.inFurnished && p.stock === 0 };
}

const visible = {
  status: "PUBLISHED",
  inCatalogue: true,
  archivedAt: null,
  category: { isActive: true },
} satisfies Prisma.ProductWhereInput;

export async function listCategories(): Promise<CategoryView[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const rows = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: {
        select: {
          products: { where: { status: "PUBLISHED", inCatalogue: true, archivedAt: null } },
        },
      },
    },
  });
  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    count: c._count.products,
    filterGroups: parseFilterGroups(c.filterGroups),
  }));
}

export type ListProductsInput = {
  category?: string;
  /** Collection group, e.g. "Sculptures": every piece tagged with any collection in it. */
  group?: string;
  tag?: string;
  q?: string;
  filters?: string[];
  sort?: SortKey;
  page?: number;
};

function catalogueWhere({
  category,
  group,
  tag,
  q,
  filters = [],
}: Omit<ListProductsInput, "sort" | "page">): Prisma.ProductWhereInput {
  const query = q?.trim();
  return {
    ...visible,
    ...(category ? { category: { slug: category, isActive: true } } : {}),
    ...(tag ? { tags: { some: { tag: { slug: tag, isActive: true } } } } : {}),
    ...(group && !tag ? { tags: { some: { tag: { group, isActive: true } } } } : {}),
    ...(filters.length ? { filterValues: { hasSome: filters } } : {}),
    ...(query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { summary: { contains: query, mode: "insensitive" } },
            { description: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
  };
}

export async function countByCategory(input: { tag?: string; q?: string; filters?: string[] }) {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const rows = await prisma.product.groupBy({
    by: ["categoryId"],
    where: catalogueWhere(input),
    _count: { _all: true },
  });
  const byId = Object.fromEntries(rows.map((r) => [r.categoryId, r._count._all])) as Record<
    string,
    number
  >;
  return { byId, total: rows.reduce((n, r) => n + r._count._all, 0) };
}

export async function countByFilterOption(
  input: { category?: string; tag?: string; q?: string },
  options: string[],
) {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const base = catalogueWhere(input);
  const counts = await Promise.all(
    options.map((option) =>
      prisma.product.count({ where: { AND: [base, { filterValues: { has: option } }] } }),
    ),
  );
  return Object.fromEntries(options.map((o, i) => [o, counts[i]])) as Record<string, number>;
}

export async function listProducts({
  category,
  group,
  tag,
  q,
  filters = [],
  sort = "featured",
  page = 1,
  pageSize = PAGE_SIZE,
}: ListProductsInput & { pageSize?: number }) {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const where = catalogueWhere({ category, group, tag, q, filters });
  const featured: Prisma.ProductOrderByWithRelationInput[] = [
    { isFeatured: "desc" },
    { sortOrder: "asc" },
    { createdAt: "desc" },
  ];
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    sort === "low"
      ? [{ furnishedPrice: { sort: "asc", nulls: "last" } }, ...featured]
      : sort === "high"
        ? [{ furnishedPrice: { sort: "desc", nulls: "last" } }, ...featured]
        : sort === "az"
          ? [{ name: "asc" }]
          : featured;
  const total = await prisma.product.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  const rows = await prisma.product.findMany({
    where,
    orderBy,
    include: cardInclude,
    skip: (current - 1) * pageSize,
    take: pageSize,
  });
  return { items: rows.map(toCard), total, page: current, pageCount };
}

export type CollectionView = { name: string; slug: string; count: number };
export type CollectionGroupView = { name: string; count: number; collections: CollectionView[] };

/** The catalogue's collection groups (tags with a group), in admin order, with live counts. */
export async function listCollectionGroups(): Promise<CollectionGroupView[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const tags = await prisma.tag.findMany({
    where: { isActive: true, NOT: { group: "" } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      name: true,
      slug: true,
      group: true,
      _count: { select: { products: { where: { product: visible } } } },
    },
  });
  const names = [...new Set(tags.map((t) => t.group))];
  const counts = await Promise.all(
    names.map((group) =>
      prisma.product.count({
        where: { ...visible, tags: { some: { tag: { group, isActive: true } } } },
      }),
    ),
  );
  return names.map((name, i) => ({
    name,
    count: counts[i]!,
    collections: tags
      .filter((t) => t.group === name)
      .map((t) => ({ name: t.name, slug: t.slug, count: t._count.products })),
  }));
}

export async function countCatalogue() {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  return prisma.product.count({ where: visible });
}

export async function getNewArrivals(limit = 8) {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const rows = await prisma.product.findMany({
    where: visible,
    orderBy: [{ createdAt: "desc" }],
    include: cardInclude,
    take: limit,
  });
  return rows.map(toCard);
}

export async function getProductsByTag(tag: string, limit = 4) {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const rows = await prisma.product.findMany({
    where: { ...visible, tags: { some: { tag: { slug: tag, isActive: true } } } },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
    include: cardInclude,
    take: limit,
  });
  return rows.map(toCard);
}

export async function getProductsByCategories(slugs: string[], limit = 4) {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const rows = await prisma.product.findMany({
    where: { ...visible, category: { slug: { in: slugs }, isActive: true } },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
    include: cardInclude,
    take: limit,
  });
  return rows.map(toCard);
}

export type ProductDetailView = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  category: { name: string; slug: string };
  priceLabel: string;
  polishedPriceLabel: string | null;
  isMadeToSize: boolean;
  specs: SpecRow[];
  /** `url` is the small copy (grids and thumbnails), `full` the large one for the gallery and viewer. */
  images: { url: string; full: string; alt: string }[];
  videoUrl: string | null;
  tags: { name: string; tone: ChipTone }[];
  /** The most specific collection the piece belongs to (e.g. "Ganesh"), for breadcrumbs. */
  collection: { name: string; slug: string } | null;
  price: number | null;
  mrp: number | null;
  soldOut: boolean;
  /** Pieces in stock can go in the cart; null stock means made to order. */
  stock: number | null;
  buyable: boolean;
};

export async function getProductBySlug(slug: string): Promise<ProductDetailView | null> {
  "use cache";
  cacheTag("catalog", `product:${slug}`);
  cacheLife("hours");
  const p = await prisma.product.findFirst({
    where: { ...visible, slug },
    include: {
      category: { select: { name: true, slug: true } },
      images: { orderBy: { sortOrder: "asc" }, select: { storageKey: true, alt: true } },
      tags: {
        where: { tag: { isActive: true } },
        select: {
          tag: { select: { name: true, slug: true, tone: true, sortOrder: true, group: true } },
        },
      },
    },
  });
  if (!p) return null;
  const collections = p.tags
    .map((t) => t.tag)
    .filter((t) => t.group)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const best =
    collections.find((t) => !/^All /.test(t.name) && t.slug !== "under-10-000") ?? collections[0];
  const money = pricing(p);
  const polished =
    p.inSemiFurnished && p.semiBasePrice != null && p.semiPolishPrice != null
      ? formatRupees(p.semiBasePrice + p.semiPolishPrice)
      : null;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    summary: p.summary,
    description: p.description,
    category: p.category,
    priceLabel: catalogPriceLabel(p),
    polishedPriceLabel: polished,
    isMadeToSize: p.furnishedPriceMode === "QUOTE" || p.catalogPriceIsFrom,
    specs: parseSpecs(p.specs),
    images: p.images.map((i) => ({
      url: mediaUrl(i.storageKey)!,
      full: mediaUrl(fullSizeKey(i.storageKey))!,
      alt: i.alt || p.name,
    })),
    videoUrl: mediaUrl(p.videoKey),
    tags: p.tags
      .map((t) => t.tag)
      .filter((t) => !t.group)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(({ name, tone }) => ({ name, tone })),
    collection: best ? { name: best.name, slug: best.slug } : null,
    ...money,
    stock: p.stock,
    buyable: money.price != null,
  };
}

/** Current web address and price of specific pieces, by SKU; hidden pieces are left out. */
export async function getPiecesBySku(skus: string[]) {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const rows = await prisma.product.findMany({
    where: { ...visible, sku: { in: skus } },
    select: {
      sku: true,
      slug: true,
      inFurnished: true,
      furnishedPriceMode: true,
      furnishedPrice: true,
      mrp: true,
      stock: true,
    },
  });
  return rows.map((p) => ({ sku: p.sku!, slug: p.slug, price: pricing(p).price }));
}

/** Pieces from the same collection (falling back to the category), for "You may also like". */
export async function getRelatedInCollection(
  productId: string,
  collection: string | null,
  categorySlug: string,
  limit = 4,
) {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const rows = await prisma.product.findMany({
    where: {
      ...visible,
      id: { not: productId },
      ...(collection
        ? { tags: { some: { tag: { slug: collection } } } }
        : { category: { slug: categorySlug } }),
    },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
    include: cardInclude,
    take: limit,
  });
  return rows.map(toCard);
}

export async function getRelatedProducts(productId: string, categorySlug: string, limit = 4) {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const rows = await prisma.product.findMany({
    where: { ...visible, id: { not: productId }, category: { slug: categorySlug } },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
    include: cardInclude,
    take: limit,
  });
  return rows.map(toCard);
}

export async function listPublishedSlugs() {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const rows = await prisma.product.findMany({ where: visible, select: { slug: true } });
  return rows.map((r) => r.slug);
}
