"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import { PieceCard } from "@/components/site/piece-card";
import { Icon } from "@/components/ui/icons";
import type { ProductCardView } from "@/lib/services/catalog";

export type CollectionTab = {
  label: string;
  href: string;
  total: number;
  items: ProductCardView[];
};

type Sort = "featured" | "low" | "high";

/** "The Complete Collection": filter tabs that re-filter instantly, with a "View all" footer. */
export function CollectionTabs({ tabs }: { tabs: CollectionTab[] }) {
  const [active, setActive] = useState(0);
  const [sort, setSort] = useState<Sort>("featured");
  const tab = tabs[active] ?? tabs[0];
  if (!tab) return null;

  const items = [...tab.items];
  if (sort !== "featured")
    items.sort((a, b) => {
      const pa = a.price ?? (sort === "low" ? Infinity : -1);
      const pb = b.price ?? (sort === "low" ? Infinity : -1);
      return sort === "low" ? pa - pb : pb - pa;
    });
  const pct = Math.round((tab.items.length / Math.max(1, tab.total)) * 100);

  return (
    <>
      <div className="rv mt-14 flex flex-wrap items-center justify-between gap-4 border-y border-line py-2.5 lg:-mx-8 lg:px-16">
        <div
          role="tablist"
          aria-label="Filter the collection"
          className="-mx-1 flex max-w-full gap-6 overflow-x-auto px-1 sm:flex-wrap sm:gap-8 sm:overflow-visible"
        >
          {tabs.map((t, i) => (
            <button
              key={t.label}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={clsx(
                "relative shrink-0 cursor-pointer border-0 bg-transparent px-0.5 py-3 text-[13.5px] whitespace-nowrap transition-colors duration-300 hover:text-wood",
                i === active
                  ? "text-wood after:absolute after:inset-x-0 after:bottom-1.5 after:h-px after:bg-gold-text"
                  : "text-faint",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-[18px]">
          <span className="text-xs text-muted" aria-live="polite">
            {tab.total} pieces
          </span>
          <label className="relative">
            <span className="sr-only">Sort</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="h-11 w-[180px] cursor-pointer appearance-none rounded-full border border-line bg-card pr-10 pl-5 text-sm text-ink"
            >
              <option value="featured">Featured</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
            </select>
            <Icon
              name="chevronDown"
              size="s"
              className="pointer-events-none absolute top-3.5 right-4 text-faint"
            />
          </label>
        </div>
      </div>

      <ul
        key={tab.label}
        className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-14 lg:grid-cols-4"
      >
        {items.map((p, i) => (
          <PieceCard
            key={p.id}
            product={p}
            className="rv"
            style={{ "--d": `${((i % 4) * 0.08).toFixed(2)}s` } as React.CSSProperties}
          />
        ))}
      </ul>

      <div className="mt-16 flex flex-col items-center gap-3.5">
        <span className="text-xs text-muted">
          Showing {tab.items.length} of {tab.total}
        </span>
        <span className="relative h-0.5 w-[120px] bg-line">
          <span
            className="absolute inset-y-0 left-0 bg-wood transition-[width] duration-[600ms]"
            style={{ width: `${pct}%` }}
          />
        </span>
        <Link
          href={tab.href}
          className="mt-2.5 inline-flex h-11 items-center justify-center rounded-full border border-wood/30 px-6 text-sm font-medium text-wood no-underline transition-[background-color,color,transform] duration-300 hover:-translate-y-px hover:bg-wood hover:text-cream"
        >
          View all {tab.total} pieces
        </Link>
      </div>
    </>
  );
}
