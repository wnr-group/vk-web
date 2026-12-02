import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "@prisma/client";
import { hashPassword } from "@/lib/auth/password";
import { MAX_ORDER_FILE_BYTES, ORDER_FILE_TYPES } from "@/lib/files";
import { nextNumber } from "@/lib/services/counter";
import {
  catalogueImageKey,
  catalogueSourceFile,
  DESIGN_SITE_MEDIA,
  HOME_DEITIES,
  siteMediaKey,
} from "@/lib/design-media";
import { BUCKETS, ensureBucket, uploadFile } from "@/lib/storage";
import {
  categories,
  demoBuyers,
  demoOrder,
  faqs,
  heroSlides,
  homeTiles,
  IMAGE_DIR,
  legalPages,
  products,
  settings,
  shopSettings,
  stories,
  siteImages,
  tags,
  tickerLines,
} from "./seed-data";

if (process.env.NODE_ENV === "production" && !process.argv.includes("--force")) {
  console.error(
    "Refusing to seed in production without --force: the seed replaces banners, FAQs and settings.",
  );
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const uploaded = new Map<string, Promise<void>>();

async function upload(key: string, file: string) {
  if (!uploaded.has(key)) {
    uploaded.set(
      key,
      readFile(path.join(IMAGE_DIR, file)).then((bytes) => uploadFile(BUCKETS.media, key, bytes)),
    );
  }
  await uploaded.get(key);
  return key;
}

async function seedCatalog() {
  const categoryIds = new Map<string, string>();
  for (const [i, c] of categories.entries()) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, sortOrder: i, filterGroups: c.filterGroups, isActive: true },
      create: { slug: c.slug, name: c.name, sortOrder: i, filterGroups: c.filterGroups },
    });
    categoryIds.set(c.slug, row.id);
  }

  const tagIds = new Map<string, string>();
  for (const [i, t] of tags.entries()) {
    const row = await prisma.tag.upsert({
      where: { slug: t.slug },
      update: {
        name: t.name,
        tone: t.tone,
        showOnCard: t.showOnCard,
        sortOrder: i,
        isActive: true,
      },
      create: { slug: t.slug, name: t.name, tone: t.tone, showOnCard: t.showOnCard, sortOrder: i },
    });
    tagIds.set(t.slug, row.id);
  }

  const now = Date.now();
  for (const [i, p] of products.entries()) {
    const data = {
      name: p.name,
      categoryId: categoryIds.get(p.category)!,
      summary: p.summary,
      description: p.description,
      specs: p.specs.map(([k, v]) => ({ k, v })) as Prisma.InputJsonValue,
      filterValues: p.filterValues,
      status: "PUBLISHED" as const,
      isFeatured: p.featured ?? false,
      sortOrder: i,
      inCatalogue: true,
      inWholesale: !!p.wholesale,
      inFurnished: !!p.furnished,
      inSemiFurnished: !!p.semi,
      catalogPriceFrom: p.catalog?.from ?? null,
      catalogPriceUnit: p.catalog?.unit ?? null,
      catalogPriceIsFrom: p.catalog?.isFrom ?? false,
      moq: p.wholesale?.moq ?? null,
      moqUnit: p.wholesale?.unit ?? null,
      furnishedPriceMode: p.furnished?.mode ?? null,
      furnishedPrice: p.furnished?.price ?? null,
      stock: p.furnished?.stock ?? null,
      shippingNote: p.furnished?.shippingNote ?? null,
      dispatchDays: p.furnished?.dispatchDays ?? null,
      semiBasePrice: p.semi?.base ?? null,
      semiPolishPrice: p.semi?.polish ?? null,
      semiPolishExtraDays: p.semi?.extraDays ?? null,
      createdAt: new Date(now - (products.length - i) * 60_000),
    };
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: data,
      create: { slug: p.slug, ...data },
    });

    const keys = await Promise.all(
      p.images.map((file, n) => upload(`products/${p.slug}/${n + 1}.jpg`, file)),
    );
    await prisma.productImage.deleteMany({ where: { productId: product.id } });
    await prisma.productImage.createMany({
      data: keys.map((storageKey, n) => ({
        productId: product.id,
        storageKey,
        alt: n === 0 ? p.name : "",
        sortOrder: n,
      })),
    });

    await prisma.productTag.deleteMany({ where: { productId: product.id } });
    if (p.tags?.length) {
      await prisma.productTag.createMany({
        data: p.tags.map((slug) => ({ productId: product.id, tagId: tagIds.get(slug)! })),
      });
    }
  }
  return products.length;
}

async function seedContent() {
  await prisma.banner.deleteMany();
  for (const [i, s] of heroSlides.entries()) {
    const imageKey = await upload(`banners/hero-${i + 1}.jpg`, s.image);
    await prisma.banner.create({
      data: {
        placement: "HOME_HERO",
        title: s.title,
        subtitle: s.subtitle,
        imageKey,
        ctaLabel: s.ctaLabel,
        ctaHref: s.ctaHref,
        sortOrder: i,
      },
    });
  }
  for (const [i, t] of homeTiles.entries()) {
    const imageKey = await upload(`banners/tile-${i + 1}.jpg`, t.image);
    await prisma.banner.create({
      data: { placement: "HOME_TILE", title: t.title, imageKey, ctaHref: t.href, sortOrder: i },
    });
  }
  for (const [i, t] of tickerLines.entries()) {
    await prisma.banner.create({
      data: {
        placement: "TICKER",
        title: t.title,
        highlight: t.highlight,
        subtitle: t.subtitle,
        ctaHref: t.href,
        sortOrder: i,
      },
    });
  }

  await prisma.faq.deleteMany();
  for (const page of ["HOME", "CUSTOM_MADE"] as const) {
    await prisma.faq.createMany({
      data: faqs[page].map(([question, answer], i) => ({ page, question, answer, sortOrder: i })),
    });
  }

  const imageKeys: Record<string, string> = {};
  for (const [slot, media] of Object.entries({ ...siteImages, ...DESIGN_SITE_MEDIA })) {
    const { file, rev } = typeof media === "string" ? { file: media, rev: 1 } : media;
    const key = siteMediaKey(slot, file, rev);
    await upload(key, file);
    imageKeys[slot] = key;
  }
  for (const deity of HOME_DEITIES)
    await upload(catalogueImageKey(deity.piece, 1), catalogueSourceFile(deity.piece, 1));
  await prisma.setting.upsert({
    where: { key: "site.images" },
    update: { value: imageKeys },
    create: { key: "site.images", value: imageKeys },
  });

  for (const [key, value] of Object.entries(settings)) {
    await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }

  await prisma.setting.upsert({
    where: { key: "shop" },
    update: {},
    create: { key: "shop", value: shopSettings },
  });
  for (const [slug, page] of Object.entries(legalPages)) {
    await prisma.page.upsert({ where: { slug }, update: {}, create: { slug, ...page } });
  }
}

async function seedBuyers() {
  for (const buyer of demoBuyers) {
    const { password, ...data } = buyer;
    await prisma.wholesaleBuyer.upsert({
      where: { email: data.email },
      update: {},
      create: {
        ...data,
        passwordHash: await hashPassword(password),
        termsAcceptedAt: new Date(),
        approvedAt: data.status === "APPROVED" ? new Date() : null,
      },
    });
  }
}

async function seedStories() {
  for (const { cover, ...story } of stories) {
    const coverKey = await upload(`stories/${cover}`, cover);
    await prisma.story.upsert({
      where: { slug: story.slug },
      update: {},
      create: { ...story, coverKey, isPublished: true, publishedAt: new Date() },
    });
  }
}

async function seedHeroVideo() {
  const file = path.join(IMAGE_DIR, "hero.mp4");
  const bytes = await readFile(file).catch(() => null);
  if (!bytes) return;
  const key = "banners/hero-sample.mp4";
  await uploadFile(BUCKETS.media, key, new Uint8Array(bytes));
  const first = await prisma.banner.findFirst({
    where: { placement: "HOME_HERO" },
    orderBy: { sortOrder: "asc" },
  });
  if (first) await prisma.banner.update({ where: { id: first.id }, data: { videoKey: key } });
}

async function seedDemoOrder() {
  const existing = await prisma.setting.findUnique({ where: { key: "track.demo" } });
  if (existing) return;
  const order = await prisma.$transaction(async (tx) => {
    const orderNo = await nextNumber(tx, "freeOrder");
    const customer = await tx.customer.upsert({
      where: { phone: demoOrder.phone },
      update: {},
      create: { name: demoOrder.name, phone: demoOrder.phone, city: "Chennai" },
    });
    const days = (n: number) => new Date(Date.now() - n * 86_400_000);
    return tx.order.create({
      data: {
        orderNo,
        kind: "FREE_ORDER",
        source: "WEBSITE",
        title: demoOrder.title,
        customerId: customer.id,
        contactName: demoOrder.name,
        contactPhone: demoOrder.phone,
        city: "Chennai",
        status: "IN_PRODUCTION",
        statusChangedAt: days(2),
        quotedPrice: demoOrder.price,
        promisedReadyDate: new Date(Date.now() + 9 * 86_400_000),
        items: { create: [{ category: "FREE", productName: demoOrder.title, ...demoOrder.item }] },
        events: {
          create: [
            {
              type: "CREATED",
              message: "Order received",
              actorType: "PUBLIC",
              toStatus: "RECEIVED",
              createdAt: days(9),
            },
            {
              type: "STATUS_CHANGED",
              message: "Status changed to Confirmed",
              actorType: "SYSTEM",
              toStatus: "CONFIRMED",
              createdAt: days(7),
            },
            {
              type: "STATUS_CHANGED",
              message: "Status changed to In Production",
              actorType: "SYSTEM",
              toStatus: "IN_PRODUCTION",
              createdAt: days(2),
            },
          ],
        },
        notes: {
          create: [
            { body: demoOrder.note, visibleToCustomer: true, authorName: "VK", createdAt: days(1) },
          ],
        },
        trackingLinks: { create: [{ token: randomBytes(24).toString("base64url") }] },
      },
      include: { trackingLinks: true },
    });
  });
  await prisma.setting.create({
    data: { key: "track.demo", value: { token: order.trackingLinks[0]!.token } },
  });
}

async function main() {
  await ensureBucket(BUCKETS.media, true);
  await ensureBucket(BUCKETS.private, false, {
    fileSizeLimit: MAX_ORDER_FILE_BYTES,
    allowedMimeTypes: Object.keys(ORDER_FILE_TYPES),
  });
  const count = await seedCatalog();
  await seedContent();
  await seedBuyers();
  await seedDemoOrder();
  await seedHeroVideo();
  await seedStories();
  console.log(
    `Seeded ${categories.length} categories, ${tags.length} tags, ${count} products, ${uploaded.size} images, banners, FAQs, settings and legal pages.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
