"use client";

import { useScrollProgress } from "./use-scroll-progress";

const WORDS = ["HAND CARVED", "SOLID WOOD", "HEIRLOOM QUALITY", "MADE TO LAST"];

/** Giant serif words that slide sideways as the band scrolls through the viewport. */
export function WordMarquee() {
  const [ref, progress] = useScrollProgress<HTMLDivElement>(0.3);
  const words = [...WORDS, ...WORDS, ...WORDS];
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="overflow-hidden border-y border-gold/30 bg-cream py-5 sm:py-7"
    >
      <div
        className="flex w-max items-center gap-12 whitespace-nowrap"
        style={{ transform: `translateX(${(8 - 36 * progress).toFixed(2)}%)` }}
      >
        {words.map((w, i) => (
          <span key={i} className="flex items-center gap-12">
            <span
              className={
                i % 2
                  ? "font-serif text-[40px] leading-none tracking-[.08em] text-transparent [-webkit-text-stroke:1px_var(--color-wood)] sm:text-[62px]"
                  : "font-serif text-[40px] leading-none tracking-[.08em] text-wood sm:text-[62px]"
              }
            >
              {w}
            </span>
            <span className="size-2 rotate-45 bg-gold" />
          </span>
        ))}
      </div>
    </div>
  );
}
