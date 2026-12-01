import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { discountPct } from "@/lib/catalog";
import { formatRupees } from "@/lib/format";
import type { ProductCardView } from "@/lib/services/catalog";

/**
 * Catalogue card from the v4 design: 3:4 photo that crossfades to a second photo and zooms on
 * hover, discount / sold-out badges, a "View details" pill that slides up, and the price in serif.
 */
export function PieceCard({
  product: p,
  className,
  style,
  sizes = "(min-width: 1024px) 25vw, 50vw",
}: {
  product: ProductCardView;
  className?: string;
  style?: React.CSSProperties;
  sizes?: string;
}) {
  const off = discountPct(p.price, p.mrp);
  return (
    <li className={className} style={style}>
      <Link
        href={`/products/${p.slug}`}
        className="group flex flex-col gap-3 text-ink no-underline"
      >
        <span className="relative block aspect-[3/4] overflow-hidden bg-gold-soft">
          {p.imageUrl && (
            <Image
              src={p.imageUrl}
              alt={p.imageAlt}
              fill
              unoptimized
              sizes={sizes}
              className={clsx(
                "object-cover transition-[opacity,transform] duration-[600ms,1100ms] ease-[ease,cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.05]",
                p.hoverImageUrl && "group-hover:opacity-0",
              )}
            />
          )}
          {p.hoverImageUrl && (
            <Image
              src={p.hoverImageUrl}
              alt=""
              fill
              unoptimized
              sizes={sizes}
              loading="lazy"
              className="object-cover opacity-0 transition-[opacity,transform] duration-[600ms,1100ms] ease-[ease,cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.05] group-hover:opacity-100"
            />
          )}
          {off && (
            <span className="absolute top-3 left-3 z-[1] bg-gold-text px-2 py-1 text-[10px] font-semibold tracking-[.14em] text-white">
              {off}% OFF
            </span>
          )}
          {p.soldOut && (
            <span className="absolute top-3 right-3 z-[1] bg-ink px-2 py-1 text-[10px] font-semibold tracking-[.12em] text-white">
              SOLD OUT
            </span>
          )}
          <span className="absolute inset-x-3 bottom-3 z-[1] flex translate-y-3 justify-center bg-card/95 p-3 text-[11px] font-semibold tracking-[.24em] text-wood opacity-0 transition-[opacity,transform] duration-[400ms,500ms] ease-[ease,cubic-bezier(.22,1,.36,1)] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 max-md:hidden">
            VIEW DETAILS
          </span>
        </span>
        <span className="line-clamp-2 min-h-[42px] text-[14.5px] leading-[1.45] transition-colors duration-300 group-hover:text-gold-text">
          {p.name}
        </span>
        <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <span className="font-serif text-[21px] text-wood">
            {p.price ? formatRupees(p.price) : p.priceLabel}
          </span>
          {off && p.mrp && (
            <>
              <s className="text-[13px] text-faint">{formatRupees(p.mrp)}</s>
              <span className="text-xs font-semibold text-whatsapp">{off}% off</span>
            </>
          )}
        </span>
      </Link>
    </li>
  );
}
