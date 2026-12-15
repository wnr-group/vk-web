/**
 * One-time import of the design's catalogue (608 hand-carved pieces, their collections and stock)
 * into the database. Runs during `vercel-build`, after migrations. A marker in `settings` stops it
 * from running again, so admin edits made afterwards are never overwritten.
 *
 *   npx tsx scripts/import-catalogue.ts            # import if not done yet
 *   npx tsx scripts/import-catalogue.ts --force    # re-run (updates the imported pieces)
 */
import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "@prisma/client";
import {
  catalogueImageKey,
  catalogueSourceFile,
  DESIGN_SITE_MEDIA,
  isDesignMediaKey,
  siteMediaKey,
  storePhotoKey,
} from "@/lib/design-media";
import { BUCKETS, listFileNames, uploadFile } from "@/lib/storage";

type Spec = { k: string; v: string };
type Item = {
  i: number;
  sku: string;
  name: string;
  slug: string;
  price: number;
  mrp: number;
  photos: number;
  inStock: boolean;
  summary: string;
  description: string;
  specs: Spec[];
  /** The piece's photos on woodencarvings.in, in order (absent if it is no longer listed there). */
  store?: string[];
};
type Col = { g: string; h: string; l: string; items: number[] };
type Data = {
  version: number;
  groups: string[];
  cols: Col[];
  premium: number[];
  products: Item[];
};

const MARKER = "catalogue.import";
/** Design groups that become real categories; a piece's first match is its category. */
const CATEGORIES = [
  { name: "Sculptures", slug: "sculptures" },
  { name: "Wall Mount Panels", slug: "wood-carved-wall-panels" },
  { name: "Wall Brackets & Others", slug: "wall-brackets-others" },
];
const IN_STOCK_QTY = 10;

const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!url) {
  console.log("[catalogue] No database URL; skipping import.");
  process.exit(0);
}
const force = process.argv.includes("--force");
const data = JSON.parse(
  readFileSync(path.join(import.meta.dirname, "catalogue/products.json"), "utf8"),
) as Data;
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

async function pool<T>(items: T[], size: number, run: (item: T) => Promise<void>) {
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) await run(items[next++]!);
    }),
  );
}

async function importCatalogue() {
  const marker = await prisma.setting.findUnique({ where: { key: MARKER } });
  const done = (marker?.value as { version?: number } | null)?.version ?? 0;
  if (done >= data.version && !force) {
    console.log(`[catalogue] Already imported (v${done}); skipping.`);
    return;
  }
  const firstRun = done === 0;
  console.log(`[catalogue] Importing ${data.products.length} pieces…`);

  const categoryIds = new Map<string, string>();
  for (const [i, c] of CATEGORIES.entries()) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      create: { name: c.name, slug: c.slug, sortOrder: -10 + i },
      update: { isActive: true },
    });
    categoryIds.set(c.name, row.id);
  }

  const tagIds = new Map<string, string>();
  for (const [i, col] of data.cols.entries()) {
    const row = await prisma.tag.upsert({
      where: { slug: col.h },
      create: { slug: col.h, name: col.l, group: col.g, showOnCard: false, sortOrder: 100 + i },
      update: { name: col.l, group: col.g, showOnCard: false, sortOrder: 100 + i, isActive: true },
    });
    tagIds.set(col.h, row.id);
  }
  const premium = await prisma.tag.upsert({
    where: { slug: "premium" },
    create: { slug: "premium", name: "Premium", tone: "gold", showOnCard: false },
    update: {},
  });

  const membership = new Map<number, Col[]>();
  for (const col of data.cols)
    for (const i of col.items) membership.set(i, [...(membership.get(i) ?? []), col]);

  const taken = new Set(
    (
      await prisma.product.findMany({
        where: { NOT: { sku: { startsWith: "LWC-" } } },
        select: { slug: true },
      })
    ).map((p) => p.slug),
  );

  let count = 0;
  await pool(data.products, 6, async (p) => {
    const cols = membership.get(p.i) ?? [];
    const category = CATEGORIES.find((c) => cols.some((col) => col.g === c.name)) ?? CATEGORIES[0]!;
    const fields = {
      name: p.name,
      slug: taken.has(p.slug) ? `${p.slug}-lwc` : p.slug,
      categoryId: categoryIds.get(category.name)!,
      summary: p.summary,
      description: p.description,
      specs: p.specs as unknown as Prisma.InputJsonValue,
      status: "PUBLISHED" as const,
      sortOrder: p.i,
      inCatalogue: true,
      inFurnished: true,
      furnishedPriceMode: p.price > 0 ? ("FIXED" as const) : ("QUOTE" as const),
      // The design lists rupees; the database stores paise.
      furnishedPrice: p.price > 0 ? p.price * 100 : null,
      mrp: p.mrp > 0 ? p.mrp * 100 : null,
      stock: p.inStock ? IN_STOCK_QTY : 0,
      dispatchDays: 5,
      archivedAt: null,
    };
    const product = await prisma.product.upsert({
      where: { sku: p.sku },
      create: { sku: p.sku, ...fields },
      update: fields,
    });
    const tags = [...new Set(cols.map((c) => tagIds.get(c.h)!))];
    if (data.premium.includes(p.i)) tags.push(premium.id);
    await prisma.$transaction([
      prisma.productImage.deleteMany({ where: { productId: product.id } }),
      prisma.productImage.createMany({
        data: Array.from({ length: p.photos }, (_, k) => ({
          productId: product.id,
          storageKey: catalogueImageKey(p.i, k + 1),
          alt: k === 0 ? p.name : `${p.name}, photo ${k + 1}`,
          sortOrder: k,
        })),
      }),
      prisma.productTag.deleteMany({ where: { productId: product.id } }),
      prisma.productTag.createMany({
        data: tags.map((tagId) => ({ productId: product.id, tagId })),
        skipDuplicates: true,
      }),
    ]);
    if (++count % 100 === 0) console.log(`[catalogue] ${count}/${data.products.length}`);
  });

  if (firstRun) {
    // The design's Collection shows only these pieces; older demo products stay in admin,
    // Custom-Made and Wholesale but leave the public catalogue.
    const hidden = await prisma.product.updateMany({
      where: { OR: [{ sku: null }, { NOT: { sku: { startsWith: "LWC-" } } }], inCatalogue: true },
      data: { inCatalogue: false },
    });
    console.log(`[catalogue] Hid ${hidden.count} older products from the Collection.`);

    // Hero copy from the v4 design, on the first (main) home slide.
    const hero = await prisma.banner.findFirst({
      where: { placement: "HOME_HERO", isActive: true },
      orderBy: { sortOrder: "asc" },
    });
    if (hero)
      await prisma.banner.update({
        where: { id: hero.id },
        data: {
          title: "VK Door & Hardwares",
          subtitle: "Handcrafted Sculpture",
          ctaLabel: "Explore The Collection",
          ctaHref: "/products",
        },
      });

    // The seed spelt the brand "Curving"; correct it in editable pages.
    const pages = await prisma.page.findMany({ where: { body: { contains: "Wood Curving" } } });
    for (const page of pages)
      await prisma.page.update({
        where: { id: page.id },
        data: { body: page.body.replaceAll("Wood Curving", "Wood Carvings") },
      });
  }

  await prisma.setting.upsert({
    where: { key: MARKER },
    create: { key: MARKER, value: { version: data.version, at: new Date().toISOString() } },
    update: { value: { version: data.version, at: new Date().toISOString() } },
  });
  console.log(`[catalogue] Done: ${count} pieces.`);
}

const MEDIA_MARKER = "design.media";
const MEDIA_VERSION = 6;
const SOURCE_DIR = path.join(import.meta.dirname, "../tests/seed-images");

async function syncDesignMedia() {
  const marker = await prisma.setting.findUnique({ where: { key: MEDIA_MARKER } });
  const done = (marker?.value as { version?: number } | null)?.version ?? 0;
  if (done >= MEDIA_VERSION && !force) {
    console.log(`[media] Already in storage (v${done}); skipping.`);
    return;
  }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
    console.log("[media] No storage credentials; skipping upload.");
    return;
  }

  const existing = new Set([
    ...(await listFileNames(BUCKETS.media, "products")),
    ...(await listFileNames(BUCKETS.media, "site")),
  ]);
  const upload = async (key: string, file: string) => {
    if (existing.has(key)) return false;
    await uploadFile(
      BUCKETS.media,
      key,
      new Uint8Array(await readFile(path.join(SOURCE_DIR, file))),
    );
    existing.add(key);
    return true;
  };

  const photos = data.products.flatMap((p) =>
    Array.from({ length: p.photos }, (_, k) => ({
      key: catalogueImageKey(p.i, k + 1),
      file: catalogueSourceFile(p.i, k + 1),
    })),
  );
  let uploaded = 0;
  await pool(photos, 8, async (photo) => {
    if (await upload(photo.key, photo.file)) uploaded++;
    if (uploaded && uploaded % 200 === 0) console.log(`[media] ${uploaded} photos uploaded…`);
  });
  console.log(
    `[media] Catalogue photos: ${uploaded} uploaded, ${photos.length - uploaded} already there.`,
  );

  const row = await prisma.setting.findUnique({ where: { key: "site.images" } });
  const slots = { ...((row?.value as Record<string, string> | null) ?? {}) };
  let filled = 0;
  for (const [slot, { file, rev }] of Object.entries(DESIGN_SITE_MEDIA)) {
    const key = siteMediaKey(slot, file, rev);
    // Keep an admin's own upload; replace an empty slot or an older design file.
    if (slots[slot] && (slots[slot] === key || !isDesignMediaKey(slot, slots[slot]))) continue;
    await upload(key, file);
    slots[slot] = key;
    filled++;
  }
  await prisma.setting.upsert({
    where: { key: "site.images" },
    create: { key: "site.images", value: slots },
    update: { value: slots },
  });
  console.log(`[media] Site images: ${filled} slots filled.`);

  const moved = await prisma.$executeRaw`
    UPDATE product_images
    SET storage_key = 'products/lwc-' || substring(storage_key from 10)
    WHERE storage_key LIKE '/catalog/%'`;
  console.log(`[media] Product photo rows moved to storage keys: ${moved}.`);

  await prisma.setting.upsert({
    where: { key: MEDIA_MARKER },
    create: { key: MEDIA_MARKER, value: { version: MEDIA_VERSION, at: new Date().toISOString() } },
    update: { value: { version: MEDIA_VERSION, at: new Date().toISOString() } },
  });
}

/** One-time: the client's updated figures (45+ years, 60+ craftsmen). Later admin edits stay. */
async function updateStats() {
  const key = "content.stats-2026-12";
  if (await prisma.setting.findUnique({ where: { key } })) return;
  const row = await prisma.setting.findUnique({ where: { key: "stats" } });
  if (row) {
    const value = { ...(row.value as Record<string, unknown>), years: "45+", craftsmen: "60+" };
    await prisma.setting.update({ where: { key: "stats" }, data: { value } });
  }
  const faqs = await prisma.faq.findMany({ where: { answer: { contains: "our 18 craftsmen" } } });
  for (const f of faqs)
    await prisma.faq.update({
      where: { id: f.id },
      data: { answer: f.answer.replaceAll("our 18 craftsmen", "our 60+ craftsmen") },
    });
  await prisma.setting.create({ data: { key, value: { at: new Date().toISOString() } } });
  console.log("[catalogue] Updated stats to 45+ years and 60+ craftsmen.");
}

/**
 * One-time: the brand is spelt "Lakshmi", not "Laxmi". Fixes text already in the database
 * (imported pieces, pages, FAQs, banners, stories, settings). Case-sensitive, so lower-case
 * identifiers such as slugs and email addresses are left alone.
 */
async function renameBrand() {
  const key = "content.brand-lakshmi";
  if (await prisma.setting.findUnique({ where: { key } })) return;
  const r = (col: string) => `${col} = replace(${col}, 'Laxmi', 'Lakshmi')`;
  const statements = [
    `UPDATE products SET ${["name", "summary", "description"].map(r).join(", ")},
       specs = replace(specs::text, 'Laxmi', 'Lakshmi')::jsonb
     WHERE name LIKE '%Laxmi%' OR summary LIKE '%Laxmi%' OR description LIKE '%Laxmi%'
       OR specs::text LIKE '%Laxmi%'`,
    `UPDATE pages SET ${["title", "body"].map(r).join(", ")}
     WHERE title LIKE '%Laxmi%' OR body LIKE '%Laxmi%'`,
    `UPDATE faqs SET ${["question", "answer"].map(r).join(", ")}
     WHERE question LIKE '%Laxmi%' OR answer LIKE '%Laxmi%'`,
    `UPDATE banners SET ${["title", "subtitle", "highlight", "cta_label"].map(r).join(", ")}
     WHERE concat_ws(' ', title, subtitle, highlight, cta_label) LIKE '%Laxmi%'`,
    `UPDATE stories SET ${["title", "excerpt", "body"].map(r).join(", ")}
     WHERE concat_ws(' ', title, excerpt, body) LIKE '%Laxmi%'`,
    `UPDATE categories SET ${r("name")} WHERE name LIKE '%Laxmi%'`,
    `UPDATE tags SET ${r("name")} WHERE name LIKE '%Laxmi%'`,
    `UPDATE settings SET value = replace(value::text, 'Laxmi', 'Lakshmi')::jsonb
     WHERE value::text LIKE '%Laxmi%'`,
  ];
  let rows = 0;
  await prisma.$transaction(async (tx) => {
    for (const sql of statements) rows += await tx.$executeRawUnsafe(sql);
    await tx.setting.create({ data: { key, value: { at: new Date().toISOString() } } });
  });
  console.log(`[catalogue] Renamed Laxmi to Lakshmi in ${rows} rows.`);
}

/** Old and new web address of the one piece whose slug carried the old spelling. */
const RENAMED_SLUG = {
  from: "handmade-wooden-krishna-statue-wall-hanging-by-laxmi-wood-carvings-36",
  to: "handmade-wooden-krishna-statue-wall-hanging-by-lakshmi-wood-carvings-36",
};

/** One-time: move that piece to its new address (next.config redirects the old one). */
async function renameBrandSlug() {
  const key = "content.brand-lakshmi-slug";
  if (await prisma.setting.findUnique({ where: { key } })) return;
  await prisma.$transaction(async (tx) => {
    const moved = await tx.product.updateMany({
      where: { slug: RENAMED_SLUG.from },
      data: { slug: RENAMED_SLUG.to },
    });
    await tx.setting.create({ data: { key, value: { at: new Date().toISOString() } } });
    console.log(`[catalogue] Moved ${moved.count} piece to the Lakshmi web address.`);
  });
}

/**
 * One-time: show 25% off instead of 10%. Selling prices stay as they are (including any changed in
 * admin); the MRP goes up to price ÷ 0.75, to the nearest ₹10. Amounts are in paise.
 */
async function raiseMrp() {
  const key = "catalogue.mrp-25-off";
  if (await prisma.setting.findUnique({ where: { key } })) return;
  await prisma.$transaction(async (tx) => {
    const rows = await tx.$executeRaw`
      UPDATE products SET mrp = round(furnished_price / 0.75 / 1000) * 1000
      WHERE mrp IS NOT NULL AND furnished_price > 0`;
    await tx.setting.create({ data: { key, value: { at: new Date().toISOString() } } });
    console.log(`[catalogue] Set the MRP for 25% off on ${rows} pieces.`);
  });
}

const STORE_MARKER = "catalogue.store-photos";
/** Stop starting new pieces after this long, so the build stays well inside Vercel's limit. */
const STORE_BUDGET_MS = 25 * 60 * 1000;
/**
 * Widths to copy, chosen to keep the photos well under 1 GB of storage (about 670 MB). A piece's
 * first two photos are the ones shoppers see in grids (the second on hover), so they get the
 * store's largest size; later photos are only reached by clicking through a piece's gallery, so
 * they get a smaller large copy and a thumbnail-sized small copy.
 */
const STORE_WIDTHS = (photo: number) =>
  photo <= 2 ? { full: 1800, card: 720 } : { full: 1200, card: 240 };

async function fetchStorePhoto(src: string, width: number) {
  const url = `${src}${src.includes("?") ? "&" : "?"}width=${width}`;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: "image/webp" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (!res.headers.get("content-type")?.includes("image/webp"))
        throw new Error(`not WebP: ${res.headers.get("content-type")}`);
      return new Uint8Array(await res.arrayBuffer());
    } catch (err) {
      if (attempt >= 3) throw new Error(`Could not fetch ${url}: ${(err as Error).message}`);
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

/**
 * One-time: replace the catalogue's small 450×600 photos with every photo of the piece from
 * woodencarvings.in, at sizes the store serves (see STORE_WIDTHS). Resumable: files already in
 * storage are skipped, and a piece's photo list only switches over once all its photos are
 * uploaded. Pieces whose photos an admin has changed are left alone.
 */
async function importStorePhotos() {
  if (await prisma.setting.findUnique({ where: { key: STORE_MARKER } })) return;
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
    console.log("[store] No storage credentials; skipping store photos.");
    return;
  }
  const started = Date.now();
  const existing = await listFileNames(BUCKETS.media, "products/store");
  const pieces = data.products.filter((p) => p.store?.length);
  let switched = 0;
  let skipped = 0;
  let failed = 0;
  let unfinished = 0;

  await pool(pieces, 6, async (p) => {
    if (Date.now() - started > STORE_BUDGET_MS) {
      unfinished++;
      return;
    }
    try {
      for (const [k, src] of p.store!.entries()) {
        for (const [size, width] of Object.entries(STORE_WIDTHS(k + 1)) as [
          "full" | "card",
          number,
        ][]) {
          const key = storePhotoKey(p.i, k + 1, size);
          if (existing.has(key)) continue;
          await uploadFile(BUCKETS.media, key, await fetchStorePhoto(src, width));
          existing.add(key);
        }
      }
      const product = await prisma.product.findUnique({
        where: { sku: p.sku },
        select: { id: true, images: { select: { storageKey: true } } },
      });
      if (!product) return;
      const done = `products/store/p${String(p.i).padStart(3, "0")}-`;
      if (product.images.length && product.images.every((i) => i.storageKey.startsWith(done))) {
        switched++;
        return;
      }
      // Only swap photo sets that are still the import's own (admin-chosen photos stay).
      if (!product.images.every((i) => i.storageKey.startsWith("products/lwc-p"))) {
        skipped++;
        return;
      }
      await prisma.$transaction([
        prisma.productImage.deleteMany({ where: { productId: product.id } }),
        prisma.productImage.createMany({
          data: p.store!.map((_, k) => ({
            productId: product.id,
            storageKey: storePhotoKey(p.i, k + 1),
            alt: k === 0 ? p.name : `${p.name}, photo ${k + 1}`,
            sortOrder: k,
          })),
        }),
      ]);
      if (++switched % 50 === 0) console.log(`[store] ${switched}/${pieces.length} pieces done…`);
    } catch (err) {
      failed++;
      console.warn(`[store] ${p.sku}: ${(err as Error).message}`);
    }
  });

  console.log(
    `[store] Photos from woodencarvings.in: ${switched} pieces switched, ${skipped} kept (edited in admin), ` +
      `${failed} failed, ${unfinished} left for the next deploy.`,
  );
  if (failed === 0 && unfinished === 0)
    await prisma.setting.create({
      data: { key: STORE_MARKER, value: { at: new Date().toISOString(), pieces: switched } },
    });
}

async function main() {
  await renameBrand();
  await renameBrandSlug();
  await updateStats();
  await importCatalogue();
  await raiseMrp();
  await syncDesignMedia();
  await importStorePhotos();
}

main()
  .catch((error) => {
    console.error("[catalogue] Import failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
