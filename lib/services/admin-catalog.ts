import "server-only";
import { Prisma, type ChipTone } from "@prisma/client";
import { updateTag } from "next/cache";
import { catalogPriceLabel, parseFilterGroups } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { isMp4, MAX_VIDEO_BYTES } from "@/lib/files";
import { mediaUrl } from "@/lib/media";
import { slugify } from "@/lib/slug";
import { BUCKETS, readObjectStart } from "@/lib/storage";
import type { ProductInput } from "@/lib/validation/product";
import { recordAudit } from "./audit";
import { removeUnusedMedia } from "./media-cleanup";

export const ADMIN_PRODUCT_TABS = {
  all: "All products",
  catalogue: "Public catalogue",
  wholesale: "Wholesale",
  furnished: "Furnished",
  semi: "Semi-Furnished",
  archived: "Archived",
} as const;
export type AdminProductTab = keyof typeof ADMIN_PRODUCT_TABS;

const TAB_WHERE: Record<AdminProductTab, Prisma.ProductWhereInput> = {
  all: { archivedAt: null },
  catalogue: { archivedAt: null, inCatalogue: true },
  wholesale: { archivedAt: null, inWholesale: true },
  furnished: { archivedAt: null, inFurnished: true },
  semi: { archivedAt: null, inSemiFurnished: true },
  archived: { archivedAt: { not: null } },
};

export const ADMIN_PAGE_SIZE = 25;

export function revalidateCatalog(slugs: string[] = []) {
  updateTag("catalog");
  for (const slug of slugs) updateTag(`product:${slug}`);
}

export async function listAdminProducts({
  tab = "all",
  q,
  category,
  visibility,
  page = 1,
}: {
  tab?: AdminProductTab;
  q?: string;
  category?: string;
  visibility?: "PUBLISHED" | "HIDDEN";
  page?: number;
}) {
  const query = q?.trim();
  const narrowing: Prisma.ProductWhereInput = {
    ...(category ? { categoryId: category } : {}),
    ...(visibility ? { status: visibility } : {}),
    ...(query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { sku: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const where: Prisma.ProductWhereInput = { AND: [TAB_WHERE[tab], narrowing] };
  const [total, rows, counts] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }],
      skip: (Math.max(1, page) - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      include: {
        category: { select: { name: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { storageKey: true } },
      },
    }),
    Promise.all(
      (Object.keys(TAB_WHERE) as AdminProductTab[]).map(
        async (t) =>
          [t, await prisma.product.count({ where: { AND: [TAB_WHERE[t], narrowing] } })] as const,
      ),
    ),
  ]);
  return {
    total,
    pageCount: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
    counts: Object.fromEntries(counts) as Record<AdminProductTab, number>,
    items: rows.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      category: p.category.name,
      imageUrl: mediaUrl(p.images[0]?.storageKey),
      channels: {
        catalogue: p.inCatalogue,
        wholesale: p.inWholesale,
        furnished: p.inFurnished,
        semi: p.inSemiFurnished,
      },
      priceLabel: catalogPriceLabel(p),
      moq: p.moq ? `${p.moq} ${p.moqUnit ?? ""}`.trim() : null,
      status: p.status,
      archived: !!p.archivedAt,
      updatedAt: p.updatedAt,
    })),
  };
}

export async function getAdminProduct(id: string) {
  const p = await prisma.product.findUnique({
    where: { id },
    include: { images: { orderBy: { sortOrder: "asc" } }, tags: { select: { tagId: true } } },
  });
  if (!p) return null;
  return {
    ...p,
    gstRatePct: p.gstRatePct?.toString() ?? "",
    weightKg: p.weightKg?.toString() ?? "",
    images: p.images.map((i) => ({ key: i.storageKey, alt: i.alt, url: mediaUrl(i.storageKey)! })),
    video: p.videoKey ? { key: p.videoKey, url: mediaUrl(p.videoKey)! } : null,
    tagIds: p.tags.map((t) => t.tagId),
  };
}

export async function listCategoryOptions() {
  const rows = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, isActive: true, filterGroups: true },
  });
  return rows.map((c) => ({ ...c, filterGroups: parseFilterGroups(c.filterGroups) }));
}

export async function listTagOptions() {
  return prisma.tag.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, tone: true, isActive: true },
  });
}

async function uniqueSlug(base: string, exceptId?: string) {
  const root = slugify(base) || "product";
  for (let n = 1; n < 200; n++) {
    const candidate = n === 1 ? root : `${root}-${n}`;
    const taken = await prisma.product.findFirst({
      where: { slug: candidate, NOT: exceptId ? { id: exceptId } : undefined },
      select: { id: true },
    });
    if (!taken) return candidate;
  }
  return `${root}-${Date.now()}`;
}

export class SlugTakenError extends Error {
  constructor(what: "product" | "category" | "tag" = "product") {
    super(`Another ${what} already uses this web address`);
  }
}

export class InvalidVideoError extends Error {
  constructor() {
    super("That video couldn't be checked. Upload an MP4 up to 30 MB.");
  }
}

export class StockChangedError extends Error {
  constructor() {
    super(
      "Stock changed while you were editing (a customer may have bought it). Reload and try again.",
    );
  }
}

export async function saveProduct(
  id: string | null,
  input: ProductInput,
  actorId: string,
  stockWas: number | null = null,
) {
  const existing = id
    ? await prisma.product.findUnique({ where: { id }, include: { images: true } })
    : null;
  if (id && !existing) throw new Error("Product not found");

  if (input.videoKey && input.videoKey !== existing?.videoKey) {
    const file = await readObjectStart(BUCKETS.media, input.videoKey, 12);
    if (!file || !isMp4(file.head) || file.size > MAX_VIDEO_BYTES) throw new InvalidVideoError();
  }

  let slug = input.slug || existing?.slug || (await uniqueSlug(input.name, id ?? undefined));
  if (input.slug && input.slug !== existing?.slug) {
    const taken = await prisma.product.findFirst({
      where: { slug: input.slug, NOT: id ? { id } : undefined },
      select: { id: true },
    });
    if (taken) throw new SlugTakenError();
    slug = input.slug;
  }

  const data = {
    name: input.name,
    slug,
    categoryId: input.categoryId,
    sku: input.sku,
    summary: input.summary,
    description: input.description,
    videoKey: input.videoKey,
    specs: input.specs as Prisma.InputJsonValue,
    filterValues: input.filterValues,
    status: input.status,
    isFeatured: input.isFeatured,
    inCatalogue: input.inCatalogue,
    inWholesale: input.inWholesale,
    inFurnished: input.inFurnished,
    inSemiFurnished: input.inSemiFurnished,
    catalogPriceFrom: input.catalogPriceFrom,
    catalogPriceUnit: input.catalogPriceUnit,
    catalogPriceIsFrom: input.catalogPriceIsFrom,
    moq: input.inWholesale ? input.moq : null,
    moqUnit: input.inWholesale ? input.moqUnit : null,
    furnishedPriceMode: input.inFurnished ? input.furnishedPriceMode : null,
    furnishedPrice: input.inFurnished ? input.furnishedPrice : null,
    stock: input.inFurnished ? input.stock : null,
    shippingNote: input.inFurnished ? input.shippingNote : null,
    dispatchDays: input.inFurnished ? input.dispatchDays : null,
    semiBasePrice: input.inSemiFurnished ? input.semiBasePrice : null,
    semiPolishPrice: input.inSemiFurnished ? input.semiPolishPrice : null,
    semiPolishExtraDays: input.inSemiFurnished ? input.semiPolishExtraDays : null,
    hsnCode: input.hsnCode,
    gstRatePct: input.gstRatePct == null ? null : new Prisma.Decimal(input.gstRatePct),
    weightKg: input.weightKg == null ? null : new Prisma.Decimal(input.weightKg),
  };

  const saved = await prisma.$transaction(async (tx) => {
    const newStock = data.stock;
    const stockChanged = existing ? newStock !== stockWas : true;
    if (existing && !stockChanged) delete (data as { stock?: number | null }).stock;
    const product = existing
      ? await tx.product
          .update({
            where: stockChanged ? { id: existing.id, stock: stockWas } : { id: existing.id },
            data,
          })
          .catch((error: unknown) => {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025")
              throw new StockChangedError();
            throw error;
          })
      : await tx.product.create({ data });
    await tx.productImage.deleteMany({ where: { productId: product.id } });
    if (input.images.length) {
      await tx.productImage.createMany({
        data: input.images.map((img, i) => ({
          productId: product.id,
          storageKey: img.key,
          alt: img.alt,
          sortOrder: i,
        })),
      });
    }
    await tx.productTag.deleteMany({ where: { productId: product.id } });
    const tags = input.tagIds.length
      ? await tx.tag.findMany({ where: { id: { in: input.tagIds } }, select: { id: true } })
      : [];
    if (tags.length)
      await tx.productTag.createMany({
        data: tags.map((tag) => ({ productId: product.id, tagId: tag.id })),
        skipDuplicates: true,
      });
    await recordAudit(
      {
        actorType: "STAFF",
        actorId,
        entity: "product",
        entityId: product.id,
        action: existing ? "updated" : "created",
        after: { name: product.name, status: product.status },
      },
      tx,
    );
    return product;
  });

  const kept = new Set(input.images.map((i) => i.key));
  const orphans = (existing?.images ?? []).map((i) => i.storageKey).filter((k) => !kept.has(k));
  if (existing?.videoKey && existing.videoKey !== input.videoKey) orphans.push(existing.videoKey);
  await removeUnusedMedia(orphans);

  revalidateCatalog([
    saved.slug,
    ...(existing && existing.slug !== saved.slug ? [existing.slug] : []),
  ]);
  return saved;
}

export async function setProductArchived(id: string, archived: boolean, actorId: string) {
  const product = await prisma.product.update({
    where: { id },
    data: { archivedAt: archived ? new Date() : null },
  });
  await recordAudit({
    actorType: "STAFF",
    actorId,
    entity: "product",
    entityId: id,
    action: archived ? "archived" : "restored",
  });
  revalidateCatalog([product.slug]);
}

export async function setProductStatus(
  id: string,
  status: "PUBLISHED" | "HIDDEN",
  actorId: string,
) {
  const product = await prisma.product.update({ where: { id }, data: { status } });
  await recordAudit({
    actorType: "STAFF",
    actorId,
    entity: "product",
    entityId: id,
    action: status === "PUBLISHED" ? "published" : "hidden",
  });
  revalidateCatalog([product.slug]);
}

export async function listAdminCategories() {
  const rows = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: { where: { archivedAt: null } } } } },
  });
  return rows.map((c) => ({ ...c, productCount: c._count.products }));
}

export async function saveCategory(
  id: string | null,
  input: {
    name: string;
    slug: string;
    isActive: boolean;
    filterGroups: { name: string; options: string[] }[];
  },
  actorId: string,
) {
  const slug = input.slug || slugify(input.name);
  const clash = await prisma.category.findFirst({
    where: { slug, NOT: id ? { id } : undefined },
    select: { id: true },
  });
  if (clash) throw new SlugTakenError("category");
  const data = {
    name: input.name,
    slug,
    isActive: input.isActive,
    filterGroups: input.filterGroups as Prisma.InputJsonValue,
  };
  const category = id
    ? await prisma.category.update({ where: { id }, data })
    : await prisma.category.create({
        data: {
          ...data,
          sortOrder:
            ((await prisma.category.aggregate({ _max: { sortOrder: true } }))._max.sortOrder ?? 0) +
            1,
        },
      });
  await recordAudit({
    actorType: "STAFF",
    actorId,
    entity: "category",
    entityId: category.id,
    action: id ? "updated" : "created",
    after: { name: category.name },
  });
  revalidateCatalog();
  return category;
}

export async function moveCategory(id: string, direction: -1 | 1, actorId: string) {
  const list = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true },
  });
  const index = list.findIndex((c) => c.id === id);
  const swap = list[index + direction];
  if (index < 0 || !swap) return;
  const reordered = [...list];
  [reordered[index], reordered[index + direction]] = [
    reordered[index + direction],
    reordered[index],
  ];
  await prisma.$transaction(
    reordered.map((c, i) =>
      prisma.category.update({ where: { id: c.id }, data: { sortOrder: i } }),
    ),
  );
  await recordAudit({
    actorType: "STAFF",
    actorId,
    entity: "category",
    entityId: id,
    action: "moved",
    before: { position: index + 1 },
    after: { position: index + direction + 1 },
  });
  revalidateCatalog();
}

export async function listAdminTags() {
  const rows = await prisma.tag.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  return rows.map((t) => ({ ...t, productCount: t._count.products }));
}

export async function saveTag(
  id: string | null,
  input: { name: string; slug: string; tone: ChipTone; showOnCard: boolean; isActive: boolean },
  actorId: string,
) {
  const slug = input.slug || slugify(input.name);
  const clash = await prisma.tag.findFirst({
    where: { slug, NOT: id ? { id } : undefined },
    select: { id: true },
  });
  if (clash) throw new SlugTakenError("tag");
  const data = { ...input, slug };
  const tag = id
    ? await prisma.tag.update({ where: { id }, data })
    : await prisma.tag.create({
        data: {
          ...data,
          sortOrder:
            ((await prisma.tag.aggregate({ _max: { sortOrder: true } }))._max.sortOrder ?? 0) + 1,
        },
      });
  await recordAudit({
    actorType: "STAFF",
    actorId,
    entity: "tag",
    entityId: tag.id,
    action: id ? "updated" : "created",
    after: { name: tag.name },
  });
  revalidateCatalog();
  return tag;
}

export async function deleteTag(id: string, actorId: string) {
  const tag = await prisma.tag.findUnique({ where: { id } });
  if (!tag) return;
  if ((await prisma.tag.deleteMany({ where: { id } })).count === 0) return;
  await recordAudit({
    actorType: "STAFF",
    actorId,
    entity: "tag",
    entityId: id,
    action: "deleted",
    before: { name: tag.name, slug: tag.slug },
  });
  revalidateCatalog();
}
