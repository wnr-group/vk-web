import type { ChipTone, FurnishedPriceMode } from "@prisma/client";
import { formatRupees } from "@/lib/format";

export type PricedProduct = {
  catalogPriceFrom: number | null;
  catalogPriceUnit: string | null;
  catalogPriceIsFrom: boolean;
  inFurnished: boolean;
  furnishedPriceMode: FurnishedPriceMode | null;
  furnishedPrice: number | null;
  inSemiFurnished: boolean;
  semiBasePrice: number | null;
};

export function catalogPriceLabel(p: PricedProduct) {
  if (p.catalogPriceFrom != null) {
    const unit = p.catalogPriceUnit ? ` / ${p.catalogPriceUnit}` : "";
    return `${p.catalogPriceIsFrom ? "From " : ""}${formatRupees(p.catalogPriceFrom)}${unit}`;
  }
  if (p.inFurnished && p.furnishedPriceMode === "FIXED" && p.furnishedPrice != null)
    return formatRupees(p.furnishedPrice);
  if (p.inSemiFurnished && p.semiBasePrice != null) return formatRupees(p.semiBasePrice);
  return "Price on request";
}

export type CardCta = "View details" | "Enquire now" | "Get a quote";

export function cardCta(p: PricedProduct): CardCta {
  if (p.catalogPriceUnit) return "Enquire now";
  if (p.inFurnished && p.furnishedPriceMode === "QUOTE") return "Get a quote";
  if (p.catalogPriceFrom == null && !p.furnishedPrice && !p.semiBasePrice) return "Get a quote";
  return "View details";
}

export type SpecRow = { k: string; v: string };

export function parseSpecs(value: unknown): SpecRow[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (r): r is SpecRow =>
      !!r &&
      typeof r === "object" &&
      typeof (r as SpecRow).k === "string" &&
      typeof (r as SpecRow).v === "string",
  );
}

export type FilterGroup = { name: string; options: string[] };

export function parseFilterGroups(value: unknown): FilterGroup[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (g): g is FilterGroup =>
      !!g &&
      typeof g === "object" &&
      typeof (g as FilterGroup).name === "string" &&
      Array.isArray((g as FilterGroup).options),
  );
}

export const TAG_TEXT: Record<ChipTone, string> = {
  ok: "text-chip-ok-fg",
  info: "text-chip-info-fg",
  warn: "text-chip-warn-fg",
  bad: "text-chip-bad-fg",
  mute: "text-chip-mute-fg",
  gold: "text-chip-gold-fg",
  purple: "text-chip-purple-fg",
};

export const SORTS = {
  featured: "Featured",
  low: "Price: low to high",
  high: "Price: high to low",
  az: "Name: A–Z",
} as const;
export type SortKey = keyof typeof SORTS;
export const PAGE_SIZE = 24;

/** Percentage off the list price, rounded; null when there is no saving to show. */
export function discountPct(price: number | null, mrp: number | null) {
  if (!price || !mrp || mrp <= price) return null;
  return Math.round(((mrp - price) / mrp) * 100);
}
