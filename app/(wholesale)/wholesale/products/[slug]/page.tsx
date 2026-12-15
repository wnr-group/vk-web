import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGallery } from "@/components/site/product-gallery";
import { SpecTable } from "@/components/site/spec-table";
import { Chip } from "@/components/ui/chip";
import { Container, PhotoPlaceholder } from "@/components/ui/primitives";
import { AddToQuoteList } from "@/components/wholesale/add-to-list";
import { requireBuyerPage } from "@/lib/auth/buyer";
import { getQuoteList } from "@/lib/services/quotes";
import { getWholesaleProduct } from "@/lib/services/wholesale-catalogue";

export const instant = false;

export const metadata: Metadata = { title: "Wholesale product", robots: { index: false } };

export default async function WholesaleProductPage({
  params,
}: PageProps<"/wholesale/products/[slug]">) {
  const buyer = await requireBuyerPage();
  const { slug } = await params;
  const [product, list] = await Promise.all([getWholesaleProduct(slug), getQuoteList(buyer.id)]);
  if (!product) notFound();
  const inList = list.items.find((i) => i.productId === product.id)?.quantity ?? null;
  return (
    <Container className="flex flex-col gap-6 pt-8 pb-20">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/wholesale">Wholesale catalogue</Link> /{" "}
        <Link href={`/wholesale?category=${product.categorySlug}`}>{product.categoryName}</Link> /{" "}
        <span aria-current="page">{product.name}</span>
      </nav>
      <div className="flex flex-wrap items-start gap-10">
        <div className="min-w-0 flex-[1_1_440px]">
          {product.images.length || product.videoUrl ? (
            <ProductGallery
              images={product.images}
              videoUrl={product.videoUrl}
              name={product.name}
            />
          ) : (
            <PhotoPlaceholder className="h-[360px]">Photo coming</PhotoPlaceholder>
          )}
        </div>
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-5">
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap gap-2">
              {product.moqText && <Chip tone="mute">MOQ {product.moqText}</Chip>}
              <Chip tone="gold">Price on quote</Chip>
            </div>
            <h1 className="text-[30px] leading-[1.1] sm:text-[36px]">{product.name}</h1>
            {product.summary && <p className="font-semibold">{product.summary}</p>}
            {product.description && <p className="text-muted">{product.description}</p>}
          </div>
          <AddToQuoteList
            key={inList ?? "out"}
            productId={product.id}
            moq={product.moq}
            moqText={product.moqText}
            listQuantity={inList}
          />
          <SpecTable specs={product.specs} />
        </div>
      </div>
    </Container>
  );
}
