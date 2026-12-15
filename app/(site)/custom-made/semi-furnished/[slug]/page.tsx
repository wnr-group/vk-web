import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductVideo } from "@/components/site/product-video";
import { PolishPicker } from "@/components/shop/polish-picker";
import { ShopBreadcrumb, ShopDetailSkeleton } from "@/components/shop/shop-detail-parts";
import { SpecTable } from "@/components/site/spec-table";
import { Chip } from "@/components/ui/chip";
import { Container } from "@/components/ui/primitives";
import { getShopProduct } from "@/lib/services/shop-catalog";

export async function generateMetadata({
  params,
}: PageProps<"/custom-made/semi-furnished/[slug]">): Promise<Metadata> {
  const product = await getShopProduct("SEMI_FURNISHED", (await params).slug);
  if (!product) return { title: "Product not found" };
  return {
    title: `${product.name} — Semi-Furnished`,
    description: product.description || product.summary,
    openGraph: { images: product.images[0] ? [product.images[0].url] : [] },
  };
}

export default function Page({ params }: PageProps<"/custom-made/semi-furnished/[slug]">) {
  return (
    <Suspense fallback={<ShopDetailSkeleton />}>
      <SemiView params={params} />
    </Suspense>
  );
}

async function SemiView({
  params,
}: {
  params: PageProps<"/custom-made/semi-furnished/[slug]">["params"];
}) {
  const { slug } = await params;
  const product = await getShopProduct("SEMI_FURNISHED", slug);
  if (!product || product.semiBasePrice == null) notFound();

  return (
    <Container className="flex flex-col gap-6 pt-8 pb-20">
      <ShopBreadcrumb channel="SEMI_FURNISHED" name={product.name} />
      <PolishPicker
        productId={product.id}
        name={product.name}
        image={product.images[0] ?? null}
        base={product.semiBasePrice}
        polishPrice={product.semiPolishPrice ?? 0}
        dispatchDays={product.dispatchDays}
        polishDays={product.semiPolishExtraDays}
      >
        <div className="flex flex-col gap-2.5">
          <div>
            <Chip tone="gold">Semi-Furnished · Polish optional</Chip>
          </div>
          <h1 className="text-[30px] leading-[1.1] sm:text-[38px]">{product.name}</h1>
          {product.description && <p className="text-muted">{product.description}</p>}
          {product.summary && <p className="text-sm font-semibold">{product.summary}</p>}
        </div>
      </PolishPicker>
      {product.videoUrl && (
        <ProductVideo
          src={product.videoUrl}
          poster={product.images[0]?.full}
          name={product.name}
          className="aspect-video w-full max-w-[640px]"
        />
      )}
      {product.specs.length > 0 && (
        <div className="max-w-[640px]">
          <SpecTable specs={product.specs} />
        </div>
      )}
    </Container>
  );
}
