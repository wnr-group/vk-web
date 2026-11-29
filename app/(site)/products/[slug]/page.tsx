import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EnquiryForm } from "@/components/site/enquiry-form";
import { ProductGallery } from "@/components/site/product-gallery";
import { SpecTable } from "@/components/site/spec-table";
import { Chip } from "@/components/ui/chip";
import { Container, Kicker } from "@/components/ui/primitives";
import { getProductBySlug, getRelatedProducts, listPublishedSlugs } from "@/lib/services/catalog";
import { getSiteSettings } from "@/lib/services/settings";
import { site, whatsappWithText } from "@/lib/site";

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
    description: product.description || product.summary,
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
    <Container className="flex animate-pulse flex-wrap gap-10 pt-16 pb-24" aria-busy="true">
      <div className="h-[340px] min-w-0 flex-[1_1_480px] rounded-xl bg-line sm:h-[500px]" />
      <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-4">
        <div className="h-4 w-40 rounded bg-line" />
        <div className="h-10 w-4/5 rounded bg-line" />
        <div className="h-20 rounded bg-line" />
        <div className="h-56 rounded-xl bg-line" />
      </div>
    </Container>
  );
}

async function ProductView({ params }: { params: PageProps<"/products/[slug]">["params"] }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [related, { contact }] = await Promise.all([
    getRelatedProducts(product.id, product.category.slug),
    getSiteSettings(),
  ]);
  const wood = product.specs.find(
    (s) => s.k.toLowerCase() === "wood" || s.k.toLowerCase() === "species",
  )?.v;
  const whatsappHref = whatsappWithText(
    contact.whatsappHref,
    `Hello VK, I'm interested in "${product.name}".`,
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || product.summary,
    category: product.category.name,
    image: product.images.map((i) => i.url),
    brand: { "@type": "Brand", name: site.brand },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Container className="flex flex-col gap-6 pt-8 pb-16">
        <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
          <Link href="/" className="text-gold-text">
            Home
          </Link>{" "}
          /{" "}
          <Link href="/products" className="text-gold-text">
            Products &amp; Carvings
          </Link>{" "}
          /{" "}
          <Link href={`/products?category=${product.category.slug}`} className="text-gold-text">
            {product.category.name}
          </Link>{" "}
          / <span aria-current="page">{product.name}</span>
        </nav>

        <div className="flex flex-wrap items-start gap-10">
          <div className="min-w-0 flex-[1_1_480px]">
            <ProductGallery images={product.images} name={product.name} />
          </div>

          <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-5">
            <div className="flex flex-col gap-2.5">
              <Kicker>
                {[product.category.name, wood?.replace(/^Seasoned /, "")]
                  .filter(Boolean)
                  .join(" · ")}
              </Kicker>
              <h1 className="text-[30px] leading-[1.1] sm:text-[38px]">{product.name}</h1>
              {product.description && <p className="text-muted">{product.description}</p>}
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="font-serif text-[30px] font-bold text-wood">
                  {product.priceLabel}
                </span>
                {product.summary && (
                  <span className="text-[13px] text-muted">{product.summary} · incl. GST</span>
                )}
              </div>
              {(product.polishedPriceLabel || product.isMadeToSize || product.tags.length > 0) && (
                <div className="flex flex-wrap gap-2">
                  {product.polishedPriceLabel && (
                    <Chip tone="gold">Polished: {product.polishedPriceLabel}</Chip>
                  )}
                  {product.isMadeToSize && <Chip tone="mute">Made to size — price on enquiry</Chip>}
                  {product.tags.map((t) => (
                    <Chip key={t.name} tone={t.tone}>
                      {t.name}
                    </Chip>
                  ))}
                </div>
              )}
            </div>

            <SpecTable specs={product.specs} />

            <EnquiryForm
              variant="product"
              product={{ slug: product.slug, name: product.name }}
              whatsappHref={whatsappHref}
              sourcePage={`/products/${product.slug}`}
            />
          </div>
        </div>
      </Container>

      {related.length > 0 && (
        <Container className="flex flex-col gap-[18px] pb-[88px]">
          <h2 className="text-[26px]">You may also like</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-[18px]">
            {related.map((r) => (
              <Link
                key={r.id}
                href={`/products/${r.slug}`}
                className="group overflow-hidden rounded-xl border border-line bg-card text-espresso no-underline"
              >
                <div className="relative h-40 bg-linen">
                  {r.imageUrl && (
                    <Image
                      src={r.imageUrl}
                      alt={r.imageAlt}
                      fill
                      sizes="300px"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  )}
                </div>
                <div className="flex flex-col gap-1 px-4 py-3.5">
                  <span className="font-semibold group-hover:text-gold-text">{r.name}</span>
                  <span className="text-[13px] text-muted">
                    {r.summary} · {r.priceLabel}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      )}
    </>
  );
}
