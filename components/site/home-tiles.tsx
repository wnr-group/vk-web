import Image from "next/image";
import Link from "next/link";
import type { BannerView } from "@/lib/services/content";

export function HomeTiles({ tiles }: { tiles: BannerView[] }) {
  if (tiles.length === 0) return null;
  return (
    <nav aria-label="Shop by" className="mx-auto max-w-[1280px] px-4 pt-[30px] sm:px-10">
      <ul className="rv-grid flex snap-x gap-5 overflow-x-auto pb-2 sm:flex-wrap sm:justify-center sm:gap-[34px] sm:overflow-visible">
        {tiles.map((t) => (
          <li key={t.id} className="rv shrink-0 snap-start">
            <Link
              href={t.ctaHref ?? "/products"}
              className="group flex flex-col items-center gap-2.5 text-espresso no-underline"
            >
              <span className="relative block">
                <span
                  aria-hidden="true"
                  className="absolute -inset-2 rounded-full border-[1.5px] border-dashed border-gold opacity-0 transition-[opacity,transform] duration-[1400ms] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:rotate-[200deg] group-hover:opacity-100"
                />
                <span className="relative block size-24 overflow-hidden rounded-full border border-espresso bg-linen transition-[transform,border-color,box-shadow] duration-[350ms] group-hover:-translate-y-1.5 group-hover:border-gold group-hover:shadow-[0_12px_24px_rgba(138,98,22,.2)] sm:size-[150px]">
                  {t.imageUrl && (
                    <Image
                      src={t.imageUrl}
                      alt=""
                      fill
                      sizes="150px"
                      className="object-cover transition-transform duration-[600ms] group-hover:scale-[1.08]"
                    />
                  )}
                </span>
              </span>
              <span className="relative text-[13px] transition-colors duration-300 group-hover:text-gold-text after:absolute after:inset-x-0 after:-bottom-[3px] after:h-px after:scale-x-0 after:bg-gold after:transition-transform after:duration-[350ms] group-hover:after:scale-x-100">
                {t.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
