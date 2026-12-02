"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { discountPct } from "@/lib/catalog";
import { formatRupees } from "@/lib/format";
import type { ProductCardView } from "@/lib/services/catalog";

const AUTOPLAY = 4200;

/** "The signature edit": auto-advancing carousel of matted premium cards with a counter. */
export function PremiumCarousel({ items }: { items: ProductCardView[] }) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [step, setStep] = useState(363);
  const listRef = useRef<HTMLUListElement>(null);
  const last = Math.max(0, items.length - 1);

  useEffect(() => {
    const measure = () => {
      const first = listRef.current?.children[0] as HTMLElement | undefined;
      if (first) setStep(first.offsetWidth + 24);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    if (paused || items.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setIdx((i) => (i >= last ? 0 : i + 1)), AUTOPLAY);
    return () => clearInterval(t);
  }, [paused, last, items.length]);

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div
      className="grid items-center gap-10 lg:grid-cols-[4fr_8fr] lg:gap-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="rv flex flex-col lg:pr-6">
        <p className="flex items-center gap-3.5 text-[11.2px] font-medium tracking-[.38em] text-gold-text uppercase">
          <span aria-hidden="true" className="h-px w-9 bg-gold-text" />
          The signature edit
        </p>
        <h2 className="mt-[22px] font-serif text-5xl leading-[.98] tracking-[-.025em] text-wood sm:text-[68px]">
          Premium
          <br />
          <em className="text-gold-text">Collection</em>
        </h2>
        <p className="mt-[26px] max-w-[340px] text-[15px] leading-[1.75] text-muted">
          Our most extraordinary carved works: grand deities, dancing apsaras and sculpted panels,
          each shaped over weeks by a master artisan and made to be passed down.
        </p>
        <div className="mt-10 flex items-center gap-3.5">
          <RoundButton
            label="Previous piece"
            icon="chevronLeft"
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
          />
          <RoundButton
            label="Next piece"
            icon="chevronRight"
            onClick={() => setIdx((i) => Math.min(last, i + 1))}
          />
          <span className="ml-3 font-serif text-3xl text-wood" aria-live="polite">
            {pad(idx + 1)}
            <span className="text-[15px] text-faint">/{pad(items.length)}</span>
          </span>
        </div>
        <span className="relative mt-[26px] block h-px max-w-[320px] bg-wood/16">
          <span
            className="absolute -top-px left-0 h-0.5 bg-gold transition-[width] duration-700 ease-[cubic-bezier(.22,1,.36,1)]"
            style={{ width: `${(((idx + 1) / Math.max(1, items.length)) * 100).toFixed(1)}%` }}
          />
        </span>
      </div>

      {/* Phones clip the strip to the column. Wider screens let it run off the right edge (the
          section clips it) but cut it at the column's left edge, so slid-past cards never cover
          the heading and arrows; the vertical bleed keeps the card shadows. */}
      <div className="relative min-w-0 overflow-hidden lg:overflow-visible lg:[clip-path:inset(-80px_-100vw_-80px_0)]">
        <ul
          ref={listRef}
          className="flex gap-6 pb-[34px] transition-transform duration-[900ms] ease-[cubic-bezier(.22,1,.36,1)]"
          style={{ transform: `translateX(${-idx * step}px)` }}
        >
          {items.map((p, i) => {
            const off = discountPct(p.price, p.mrp);
            return (
              <li
                key={p.id}
                className="rvx w-[78vw] max-w-[339px] shrink-0 sm:w-[339px]"
                style={{ "--d": `${(i * 0.1).toFixed(2)}s` } as React.CSSProperties}
                aria-hidden={i < idx || undefined}
              >
                <Link
                  href={`/products/${p.slug}`}
                  tabIndex={i < idx ? -1 : undefined}
                  className="group relative block no-underline"
                >
                  <span className="block bg-card px-3.5 pt-3.5 shadow-[0_24px_50px_rgba(73,53,38,.16)]">
                    <span className="relative block aspect-[3/4] overflow-hidden">
                      {p.imageUrl && (
                        <Image
                          src={p.imageUrl}
                          alt={p.imageAlt}
                          fill
                          unoptimized
                          sizes="339px"
                          className="object-cover transition-transform duration-[1100ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.06]"
                        />
                      )}
                      {off && (
                        <span className="absolute top-3.5 right-3.5 bg-gold-text px-2 py-1 text-[9.5px] font-semibold tracking-[.16em] text-white">
                          {off}% OFF
                        </span>
                      )}
                      <span className="absolute top-3.5 left-3.5 bg-card px-2 py-1 text-[9.5px] font-semibold tracking-[.22em] text-wood">
                        NO. {pad(i + 1)}
                      </span>
                    </span>
                    <span className="block h-[60px]" />
                  </span>
                  <span className="absolute inset-x-5 -bottom-[22px] flex items-center justify-between gap-3 bg-wood px-[18px] py-4 text-cream shadow-[0_18px_36px_rgba(36,21,9,.3)]">
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="text-[9.5px] tracking-[.24em] text-gold">MASTERPIECE</span>
                      <span className="line-clamp-2 font-serif text-xl leading-[1.15]">
                        {p.name.split(" – ")[0]}
                      </span>
                      <span className="flex items-baseline gap-2">
                        <span className="font-serif text-lg text-gold-light">
                          {p.price ? formatRupees(p.price) : p.priceLabel}
                        </span>
                        {off && p.mrp && (
                          <s className="text-xs text-cream/55">{formatRupees(p.mrp)}</s>
                        )}
                      </span>
                    </span>
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-gold/65 transition-[transform,background-color,color] duration-[450ms,350ms,350ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:rotate-45 group-hover:bg-gold group-hover:text-cocoa">
                      <svg
                        viewBox="0 0 24 24"
                        className="size-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.8}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M7 17L17 7M9 7h8v8" />
                      </svg>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function RoundButton({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: "chevronLeft" | "chevronRight";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex size-[52px] cursor-pointer items-center justify-center rounded-full border border-wood/30 bg-transparent text-wood transition-colors duration-300 hover:bg-wood hover:text-cream"
    >
      <Icon name={icon} size="s" />
    </button>
  );
}
