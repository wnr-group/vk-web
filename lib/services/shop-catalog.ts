import "server-only";
import type { Prisma } from "@prisma/client";
import { cacheLife, cacheTag } from "next/cache";
import { parseSpecs, type SpecRow } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { formatRupees } from "@/lib/format";
import { fullSizeKey } from "@/lib/design-media";
import { mediaUrl } from "@/lib/media";
import type { ShopChannel } from "@/lib/shop";

export const SHOP_SORTS = {
  featured: "Featured",
  price: "Price: low to high",
  newest: "Newest",
} as const;
export type ShopSort = keyof typeof SHOP_SORTS;

export const visibleShopProduct = {
  status: "PUBLISHED",
  archivedAt: null,
  category: { isActive: true },
} satisfies Prisma.ProductWhereInput;

function channelWhere(channel: ShopChannel): Prisma.ProductWhereInput {
  return {
    ...visibleShopProduct,
    ...(channel === "FURNISHED"
      ? { inFurnished: true, furnishedPriceMode: { not: null } }
      : { inSemiFurnished: true, semiBasePrice: { not: null } }),
  };
}

export type ShopCardView = {
  id: string;
  slug: string;
  name: string;
  spec: string;
  imageUrl: string | null;
  imageAlt: string;
  priceLabel: string;
  subLabel: string;
  action: "buy" | "quote" | "polish";
};

const cardSelect = {
  id: true,
  slug: true,
  name: true,
  summary: true,
  furnishedPriceMode: true,
  furnishedPrice: true,
  catalogPriceFrom: true,
  dispatchDays: true,
  semiBasePrice: true,
  semiPolishPrice: true,
  images: { orderBy: { sortOrder: "asc" }, take: 1, select: { storageKey: true, alt: true } },
} satisfies Prisma.ProductSelect;

type CardRow = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

function toCard(p: CardRow, channel: ShopChannel): ShopCardView {
  const base = {
    id: p.id,
    slug: p.slug,
    name: p.name,
    spec: p.summary,
    imageUrl: mediaUrl(p.images[0]?.storageKey),
    imageAlt: p.images[0]?.alt || p.name,
  };
  if (channel === "SEMI_FURNISHED") {
    return {
      ...base,
      priceLabel: formatRupees(p.semiBasePrice ?? 0),
      subLabel: p.semiPolishPrice
        ? `+ ${formatRupees(p.semiPolishPrice)} if polished`
        : "polishing optional",
      action: "polish",
    };
  }
  if (p.furnishedPriceMode === "FIXED" && p.furnishedPrice != null) {
    return {
      ...base,
      priceLabel: formatRupees(p.furnishedPrice),
      subLabel: p.dispatchDays ? `incl. GST · ships in ${p.dispatchDays} days` : "incl. GST",
      action: "buy",
    };
  }
  return {
    ...base,
    priceLabel: p.catalogPriceFrom
      ? `From ${formatRupees(p.catalogPriceFrom)}`
      : "Price on request",
    subLabel: "quoted to size",
    action: "quote",
  };
}

function orderFor(sort: ShopSort, channel: ShopChannel): Prisma.ProductOrderByWithRelationInput[] {
  if (sort === "newest") return [{ createdAt: "desc" }];
  if (sort === "price") {
    return channel === "FURNISHED"
      ? [{ furnishedPrice: { sort: "asc", nulls: "last" } }, { name: "asc" }]
      : [{ semiBasePrice: { sort: "asc", nulls: "last" } }, { name: "asc" }];
  }
  return [{ isFeatured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }];
}

export async function listShopProducts(
  channel: ShopChannel,
  { category, sort, page = 1 }: { category?: string; sort: ShopSort; page?: number },
) {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const base = channelWhere(channel);
  const where: Prisma.ProductWhereInput = {
    AND: [base, category ? { category: { slug: category } } : {}],
  };
  const [grouped, categories] = await Promise.all([
    prisma.product.groupBy({ by: ["categoryId"], where: base, _count: true }),
    prisma.category.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);
  const counts = new Map(grouped.map((g) => [g.categoryId, g._count]));
  const total = grouped.reduce((n, g) => n + g._count, 0);
  const categoryId = categories.find((c) => c.slug === category)?.id;
  const matching = category ? (counts.get(categoryId ?? "") ?? 0) : total;
  const pageSize = 120;
  const pageCount = Math.max(1, Math.ceil(matching / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  const rows = await prisma.product.findMany({
    where,
    select: cardSelect,
    orderBy: [...orderFor(sort, channel), { id: "asc" }],
    skip: (current - 1) * pageSize,
    take: pageSize,
  });
  return {
    pageCount,
    current,
    items: rows.map((r) => toCard(r, channel)),
    total,
    categories: categories.map((c) => ({
      name: c.name,
      slug: c.slug,
      count: counts.get(c.id) ?? 0,
    })),
  };
}

export type ShopProductView = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  categoryName: string;
  /** `url` is the grid-size photo, `full` the large one for the gallery and viewer. */
  images: { url: string; full: string; alt: string }[];
  videoUrl: string | null;
  specs: SpecRow[];
  furnishedPriceMode: "FIXED" | "QUOTE" | null;
  furnishedPrice: number | null;
  catalogPriceFrom: number | null;
  shippingNote: string | null;
  dispatchDays: number | null;
  semiBasePrice: number | null;
  semiPolishPrice: number | null;
  semiPolishExtraDays: number | null;
};

export async function getShopProduct(
  channel: ShopChannel,
  slug: string,
): Promise<ShopProductView | null> {
  "use cache";
  cacheTag("catalog", `product:${slug}`);
  cacheLife("hours");
  const p = await prisma.product.findFirst({
    where: { AND: [channelWhere(channel), { slug }] },
    include: {
      category: { select: { name: true } },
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
    images: p.images.map((i) => ({
      url: mediaUrl(i.storageKey)!,
      full: mediaUrl(fullSizeKey(i.storageKey))!,
      alt: i.alt || p.name,
    })),
    videoUrl: mediaUrl(p.videoKey),
    specs: parseSpecs(p.specs),
    furnishedPriceMode: p.furnishedPriceMode,
    furnishedPrice: p.furnishedPrice,
    catalogPriceFrom: p.catalogPriceFrom,
    shippingNote: p.shippingNote,
    dispatchDays: p.dispatchDays,
    semiBasePrice: p.semiBasePrice,
    semiPolishPrice: p.semiPolishPrice,
    semiPolishExtraDays: p.semiPolishExtraDays,
  };
}

export async function getLiveStock(productId: string) {
  const row = await prisma.product.findUnique({
    where: { id: productId },
    select: { stock: true },
  });
  return row?.stock ?? null;
}
