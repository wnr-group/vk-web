import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { PhotoPlaceholder } from "@/components/ui/primitives";
import { TAG_TEXT } from "@/lib/catalog";
import type { ProductCardView } from "@/lib/services/catalog";

const actClass =
  "flex size-[34px] items-center justify-center rounded-full bg-card text-espresso opacity-0 shadow-[0_4px_10px_rgba(0,0,0,.12)] translate-x-4 transition-[opacity,transform,background-color] duration-300 group-hover:translate-x-0 group-hover:opacity-100";

function ActIcon({ d, children }: { d?: string; children?: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {d && <path d={d} />}
      {children}
    </svg>
  );
}

export function ProductCard({
  product,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  className,
}: {
  product: ProductCardView;
  sizes?: string;
  className?: string;
}) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className={clsx("group flex flex-col gap-2.5 text-espresso no-underline", className)}
    >
      <span className="relative block aspect-square overflow-hidden rounded-[10px] border border-line-soft bg-linen transition-[box-shadow,transform] duration-[350ms] group-hover:-translate-y-[3px] group-hover:shadow-[0_14px_28px_rgba(43,24,16,.12)]">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.imageAlt}
            fill
            sizes={sizes}
            className={clsx(
              "object-cover [transition:opacity_.5s,transform_.8s]",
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
            className="object-cover opacity-0 [transition:opacity_.5s,transform_.8s] group-hover:scale-[1.04] group-hover:opacity-100"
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
        <span
          aria-hidden="true"
          className="absolute top-2.5 right-2.5 z-[2] flex flex-col gap-2 max-md:hidden"
        >
          <span className={actClass}>
            <ActIcon d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
          </span>
          <span className={clsx(actClass, "group-hover:delay-[70ms]")}>
            <ActIcon d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z">
              <circle cx="12" cy="12" r="3" />
            </ActIcon>
          </span>
        </span>
        <span className="absolute inset-x-2.5 bottom-2.5 translate-y-2.5 rounded-md bg-card/95 p-2.5 text-center text-[13px] font-semibold opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100 max-md:hidden">
          {product.cta}
        </span>
      </span>
      <span className="self-start bg-[linear-gradient(var(--color-gold),var(--color-gold))] bg-[length:0_1px] bg-left-bottom bg-no-repeat text-sm leading-[1.45] text-bark transition-[background-size,color] duration-[450ms] group-hover:bg-[length:100%_1px] group-hover:text-gold-text">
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
        "rv-grid grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-[22px] lg:grid-cols-4 lg:gap-y-10",
        className,
      )}
    >
      {products.map((p) => (
        <ProductCard key={p.id} product={p} className="rv" />
      ))}
    </div>
  );
}
