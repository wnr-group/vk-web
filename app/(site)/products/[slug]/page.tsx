import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BuyPanel } from "@/components/shop/buy-panel";
import { EnquiryForm } from "@/components/site/enquiry-form";
import { PieceCard } from "@/components/site/piece-card";
import { ProductGallery } from "@/components/site/product-gallery";
import { ProductAccordion } from "@/components/site/product-accordion";
import { Icon } from "@/components/ui/icons";
import { discountPct } from "@/lib/catalog";
import { formatRupees } from "@/lib/format";
import {
  getProductBySlug,
  getRelatedInCollection,
  listPublishedSlugs,
} from "@/lib/services/catalog";
import { getSiteSettings } from "@/lib/services/settings";
import { site, whatsappWithText } from "@/lib/site";

const wrap = "mx-auto max-w-[1272px] px-4 sm:px-6";

export async function generateStaticParams() {
  return (await listPublishedSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: (product.description || product.summary).slice(0, 300),
    openGraph: { images: product.images[0] ? [product.images[0].url] : [] },
  };
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductView params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <div
      className={`${wrap} grid animate-pulse gap-14 pt-16 pb-24 lg:grid-cols-[7fr_5fr]`}
      aria-busy="true"
    >
      <div className="aspect-[3/4] bg-gold-soft" />
      <div className="flex flex-col gap-4">
        <div className="h-4 w-40 bg-gold-soft" />
        <div className="h-12 w-4/5 bg-gold-soft" />
        <div className="h-24 bg-gold-soft" />
      </div>
    </div>
  );
}

const TRUST = [
  ["100% hand carved", "M14 4l6 6-9 9H5v-6zM12 6l6 6"],
  [
    "Safe, tracked delivery",
    "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  ],
  ["Secure payment", "M12 3l7 3v6c0 4-3 7.5-7 9-4-1.5-7-5-7-9V6zM9 12l2 2 4-4"],
] as const;

async function ProductView({ params }: { params: PageProps<"/products/[slug]">["params"] }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [related, { contact }] = await Promise.all([
    getRelatedInCollection(product.id, product.collection?.slug ?? null, product.category.slug),
    getSiteSettings(),
  ]);
  const whatsappHref = whatsappWithText(
    contact.whatsappHref,
    `Hello, I'm interested in "${product.name}".`,
  );
  const off = discountPct(product.price, product.mrp);
  const catName = product.collection?.name ?? product.category.name;
  const catHref = product.collection
    ? `/products?collection=${product.collection.slug}`
    : `/products?category=${product.category.slug}`;
  const inStock = !product.soldOut;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || product.summary,
    category: catName,
    image: product.images.map((i) => i.full),
    brand: { "@type": "Brand", name: site.brand },
    ...(product.price
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "INR",
            price: (product.price / 100).toFixed(0),
            availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <section className={`${wrap} pt-7 pb-[72px]`}>
        <nav aria-label="Breadcrumb" className="text-[12.5px] text-faint">
          <Link href="/" className="text-faint no-underline hover:text-wood">
            Home
          </Link>{" "}
          /{" "}
          <Link href="/products" className="text-faint no-underline hover:text-wood">
            Collection
          </Link>{" "}
          /{" "}
          <Link href={catHref} className="text-faint no-underline hover:text-wood">
            {catName}
          </Link>{" "}
          /{" "}
          <span aria-current="page" className="text-wood">
            {product.name}
          </span>
        </nav>

        <div className="mt-6 grid items-start gap-10 lg:grid-cols-[7fr_5fr] lg:gap-14">
          <div className="lg:sticky lg:top-24">
            <ProductGallery
              images={product.images}
              videoUrl={product.videoUrl}
              name={product.name}
              badge={off ? `${off}% OFF` : null}
            />
          </div>

          <div className="flex flex-col gap-[22px]">
            <div>
              <p className="text-[11.2px] font-medium tracking-[.38em] text-gold-text uppercase">
                {catName}
              </p>
              <h1 className="mt-3.5 font-serif text-[32px] leading-[1.1] tracking-[-.015em] text-wood sm:text-[40px]">
                {product.name}
              </h1>
            </div>

            <div className="flex flex-col gap-1.5 border-b border-line pb-[22px]">
              <div className="flex flex-wrap items-baseline gap-3.5">
                <span className="font-serif text-[38px] text-wood">
                  {product.price ? formatRupees(product.price) : product.priceLabel}
                </span>
                {off && product.mrp && product.price && (
                  <>
                    <span className="text-base text-faint">
                      MRP <s>{formatRupees(product.mrp)}</s>
                    </span>
                    <span className="rounded-full bg-chip-ok px-2.5 py-1 text-xs font-semibold text-whatsapp">
                      Save {formatRupees(product.mrp - product.price)} ({off}% off)
                    </span>
                  </>
                )}
              </div>
              {product.price != null && (
                <span className="text-[12.5px] text-faint">
                  Inclusive of all taxes · Free shipping across India
                </span>
              )}
              {product.buyable && (
                <span
                  className={`mt-1.5 inline-flex items-center gap-2 text-[13px] ${inStock ? "text-whatsapp" : "text-danger"}`}
                >
                  <span
                    className={`size-2 rounded-full ${inStock ? "bg-whatsapp" : "bg-danger"}`}
                  />
                  {inStock ? "In stock · ready to ship" : "Sold out · can be made to order"}
                </span>
              )}
            </div>

            {product.buyable && (
              <BuyPanel productId={product.id} channel="FURNISHED" maxQty={product.stock ?? 10} />
            )}

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-whatsapp px-7 text-[14.5px] font-medium text-white no-underline transition-[background-color,transform] duration-300 hover:-translate-y-px hover:bg-whatsapp-hover"
            >
              <Icon name="whatsapp" />
              Enquire on WhatsApp
            </a>

            <div className="grid grid-cols-3 gap-2.5 text-center text-[11.5px] text-muted">
              {TRUST.map(([label, d]) => (
                <span
                  key={label}
                  className="flex flex-col items-center gap-2 border border-line bg-card px-1.5 py-3.5"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="size-5 text-gold-text"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d={d} />
                  </svg>
                  {label}
                </span>
              ))}
            </div>

            <ProductAccordion description={product.description} specs={product.specs} />

            {!product.buyable && (
              <EnquiryForm
                variant="product"
                product={{ slug: product.slug, name: product.name }}
                whatsappHref={whatsappHref}
                sourcePage={`/products/${product.slug}`}
              />
            )}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t border-line bg-card pt-20 pb-24">
          <div className={wrap}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11.2px] font-medium tracking-[.38em] text-gold-text uppercase">
                  From the same collection
                </p>
                <h2 className="mt-3 font-serif text-[36px] leading-none text-wood sm:text-[44px]">
                  You may also <em className="text-gold-text">like</em>
                </h2>
              </div>
              <Link
                href={catHref}
                className="text-[13px] font-semibold text-wood no-underline hover:text-gold-text"
              >
                View all {catName} →
              </Link>
            </div>
            <ul className="mt-9 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-7 lg:grid-cols-4">
              {related.map((r, i) => (
                <PieceCard
                  key={r.id}
                  product={r}
                  className="rv"
                  style={{ "--d": `${(i * 0.08).toFixed(2)}s` } as React.CSSProperties}
                />
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
