import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PhotoPlaceholder } from "@/components/ui/primitives";
import type { ProductCardView } from "@/lib/services/catalog";

export function CatalogueCard({ product }: { product: ProductCardView }) {
  const href = `/products/${product.slug}`;
  return (
    <Card className="flex flex-col overflow-hidden">
      <Link
        href={href}
        className="relative block h-[180px] bg-linen"
        tabIndex={-1}
        aria-hidden="true"
      >
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt=""
            fill
            sizes="(min-width: 1280px) 300px, (min-width: 640px) 45vw, 100vw"
            className="object-cover"
          />
        ) : (
          <PhotoPlaceholder className="absolute inset-0 rounded-none">
            Photo coming
          </PhotoPlaceholder>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 px-4 pt-3.5 pb-4">
        <span className="text-xs font-semibold tracking-[0.08em] text-muted uppercase">
          {product.categoryName}
        </span>
        <Link
          href={href}
          className="text-base font-semibold text-espresso no-underline hover:text-gold-text"
        >
          {product.name}
        </Link>
        {product.summary && <span className="text-[13px] text-muted">{product.summary}</span>}
        <span className="mt-1 font-serif text-[19px] font-bold text-wood">
          {product.priceLabel}
        </span>
        <div className="mt-auto flex gap-2 pt-2.5">
          <ButtonLink href={href} variant="line" size="sm" className="flex-1">
            Details
          </ButtonLink>
          <ButtonLink
            href={`/contact?product=${encodeURIComponent(product.slug)}`}
            size="sm"
            className="flex-1"
          >
            Enquire
          </ButtonLink>
        </div>
      </div>
    </Card>
  );
}
