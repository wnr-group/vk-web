import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { BuyPanel } from "@/components/shop/buy-panel";
import { DeliveryCheck } from "@/components/shop/delivery-check";
import { ShopBreadcrumb, ShopDetailSkeleton } from "@/components/shop/shop-detail-parts";
import { ProductGallery } from "@/components/site/product-gallery";
import { SpecTable } from "@/components/site/spec-table";
import { ButtonLink } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { Container, PhotoPlaceholder } from "@/components/ui/primitives";
import { formatRupees } from "@/lib/format";
import { getShopSettings, releaseExpiredHolds } from "@/lib/services/shop";
import { getLiveStock, getShopProduct } from "@/lib/services/shop-catalog";
import { getSiteSettings } from "@/lib/services/settings";
import { whatsappWithText } from "@/lib/site";

const liveStock = cache(async (productId: string) => {
  await releaseExpiredHolds();
  return getLiveStock(productId);
});

export async function generateMetadata({
  params,
}: PageProps<"/custom-made/furnished/[slug]">): Promise<Metadata> {
  const product = await getShopProduct("FURNISHED", (await params).slug);
  if (!product) return { title: "Product not found" };
  return {
    title: `${product.name} — Furnished`,
    description: product.description || product.summary,
    openGraph: { images: product.images[0] ? [product.images[0].url] : [] },
  };
}

export default function Page({ params }: PageProps<"/custom-made/furnished/[slug]">) {
  return (
    <Suspense fallback={<ShopDetailSkeleton />}>
      <FurnishedView params={params} />
    </Suspense>
  );
}

async function FurnishedView({
  params,
}: {
  params: PageProps<"/custom-made/furnished/[slug]">["params"];
}) {
  const { slug } = await params;
  const product = await getShopProduct("FURNISHED", slug);
  if (!product) notFound();
  const [shop, { contact }] = await Promise.all([getShopSettings(), getSiteSettings()]);
  const fixed = product.furnishedPriceMode === "FIXED" && product.furnishedPrice != null;
  const whatsappHref = whatsappWithText(
    contact.whatsappHref,
    `Hello VK, I have a question about "${product.name}" (Furnished).`,
  );

  return (
    <Container className="flex flex-col gap-6 pt-8 pb-20">
      <ShopBreadcrumb channel="FURNISHED" name={product.name} />
      <div className="flex flex-wrap items-start gap-10">
        <div className="min-w-0 flex-[1_1_480px]">
          {product.images.length > 0 || product.videoUrl ? (
            <ProductGallery
              images={product.images}
              videoUrl={product.videoUrl}
              name={product.name}
            />
          ) : (
            <PhotoPlaceholder className="h-[340px] sm:h-[520px]">Photo coming</PhotoPlaceholder>
          )}
        </div>

        <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-5">
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap gap-2">
              <Chip tone={fixed ? "ok" : "gold"}>
                {fixed ? "Furnished · Ready to ship" : "Furnished · Made to size"}
              </Chip>
              {fixed && (
                <Suspense fallback={null}>
                  <StockChip productId={product.id} />
                </Suspense>
              )}
            </div>
            <h1 className="text-[30px] leading-[1.1] sm:text-[36px]">{product.name}</h1>
            <p className="text-muted">{product.description || product.summary}</p>
          </div>

          {fixed ? (
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="font-serif text-[34px] font-bold text-wood">
                {formatRupees(product.furnishedPrice!)}
              </span>
              <span className="text-[13px] text-muted">
                Inclusive of GST · shipping calculated at checkout
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="font-serif text-[30px] font-bold text-wood">
                {product.catalogPriceFrom
                  ? `From ${formatRupees(product.catalogPriceFrom)}`
                  : "Price on request"}
              </span>
              <span className="text-[13px] text-muted">Quoted to your size and finish</span>
            </div>
          )}

          {product.shippingNote && (
            <div className="flex gap-3.5 rounded-xl border border-success-line bg-success-soft px-[18px] py-4 text-sm">
              <Icon name="truck" className="mt-0.5 shrink-0 text-success" />
              <div className="flex flex-col gap-1">
                <strong>Shipping note</strong>
                <span>{product.shippingNote}</span>
              </div>
            </div>
          )}

          {fixed ? (
            <>
              <DeliveryCheck
                fee={shop.shippingFee}
                freeAbove={shop.freeShippingAbove}
                days={shop.deliveryDays}
                price={product.furnishedPrice!}
              />
              <Suspense fallback={<div className="h-11 animate-pulse rounded-lg bg-line" />}>
                <LiveBuyPanel productId={product.id} />
              </Suspense>
            </>
          ) : (
            <ButtonLink href={`/contact?product=${product.slug}&type=QUOTE`} block>
              Get Quote
            </ButtonLink>
          )}

          <ButtonLink href={whatsappHref} variant="whatsapp" target="_blank" rel="noopener">
            <Icon name="whatsapp" size="s" />
            Ask about this piece
          </ButtonLink>

          <SpecTable specs={product.specs} />
        </div>
      </div>
    </Container>
  );
}

async function StockChip({ productId }: { productId: string }) {
  const stock = await liveStock(productId);
  if (stock == null) return null;
  return stock > 0 ? <Chip tone="mute">In stock: {stock}</Chip> : <Chip tone="bad">Sold out</Chip>;
}

async function LiveBuyPanel({ productId }: { productId: string }) {
  const stock = await liveStock(productId);
  return <BuyPanel productId={productId} channel="FURNISHED" maxQty={stock ?? 20} />;
}
