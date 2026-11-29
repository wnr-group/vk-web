import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { PhotoPlaceholder } from "@/components/ui/primitives";
import { TAG_TEXT } from "@/lib/catalog";
import type { ProductCardView } from "@/lib/services/catalog";

export function ProductCard({
  product,
  sizes = "(min-width: 1024px) 25vw, 50vw",
}: {
  product: ProductCardView;
  sizes?: string;
}) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col gap-2.5 text-espresso no-underline"
    >
      <span className="relative block aspect-square overflow-hidden rounded-[10px] border border-line-soft bg-linen transition-[box-shadow,transform] duration-300 group-hover:-translate-y-[3px] group-hover:shadow-[0_14px_28px_rgba(43,24,16,.12)]">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.imageAlt}
            fill
            sizes={sizes}
            className={clsx(
              "object-cover transition-[opacity,transform] duration-700",
              product.hoverImageUrl && "group-hover:opacity-0",
            )}
          />
        ) : (
          <PhotoPlaceholder className="absolute inset-0 rounded-none">
            Photo coming
          </PhotoPlaceholder>
        )}
        {product.hoverImageUrl && (
          <Image
            src={product.hoverImageUrl}
            alt=""
            fill
            sizes={sizes}
            className="object-cover opacity-0 transition-[opacity,transform] duration-700 group-hover:scale-[1.04] group-hover:opacity-100"
          />
        )}
        {product.badge && (
          <span
            className={clsx(
              "absolute top-2.5 left-2.5 rounded bg-card px-2 py-[3px] text-[11px] font-semibold",
              TAG_TEXT[product.badge.tone],
            )}
          >
            {product.badge.name}
          </span>
        )}
        <span className="absolute inset-x-2.5 bottom-2.5 translate-y-2.5 rounded-md bg-card/95 p-2.5 text-center text-[13px] font-semibold opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100 max-md:hidden">
          {product.cta}
        </span>
      </span>
      <span className="self-start bg-[linear-gradient(var(--color-gold),var(--color-gold))] bg-[length:0_1px] bg-left-bottom bg-no-repeat text-sm leading-[1.45] text-bark transition-[background-size,color] duration-500 group-hover:bg-[length:100%_1px] group-hover:text-gold-text">
        {product.name}
      </span>
      <span className="-mt-0.5 text-[17px] font-semibold transition-colors duration-300 group-hover:text-gold-text">
        {product.priceLabel}
      </span>
    </Link>
  );
}

export function ProductGrid({
  products,
  className,
}: {
  products: ProductCardView[];
  className?: string;
}) {
  return (
    <div
      className={clsx(
        "grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-[22px] lg:grid-cols-4 lg:gap-y-10",
        className,
      )}
    >
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
