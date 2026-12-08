export function catalogueImageKey(piece: number, photo: number) {
  return `products/lwc-p${String(piece).padStart(3, "0")}-${photo}.webp`;
}

export function catalogueSourceFile(piece: number, photo: number) {
  return `catalog/p${String(piece).padStart(3, "0")}-${photo}.webp`;
}

export const HOME_DEITIES = [
  { name: "Ganesha", href: "/products?collection=ganesh", piece: 13 },
  { name: "Lakshmi", href: "/products?collection=lakshmi", piece: 31 },
  { name: "Hanuman", href: "/products?collection=hanuman", piece: 10 },
  { name: "Saraswathi", href: "/products?collection=sarawathi", piece: 51 },
  { name: "Buddha", href: "/products?collection=buddha", piece: 86 },
  { name: "Krishna", href: "/products?collection=krishna", piece: 47 },
] as const;

/** The piece leaning against the hero video (its photo is the `heroFeature` slot). */
export const HERO_FEATURE = {
  slug: "premium-wooden-radha-krishna-sculpture-handmade-masterpiece-48",
  label: "Radha Krishna",
  alt: "Hand-carved Radha Krishna sculpture",
};

/**
 * Design artwork for each site image slot (files in tests/seed-images). Bump `rev` when the design
 * replaces a file: the next deploy uploads it under a new key and swaps it in, unless an admin
 * has uploaded their own image for that slot.
 */
export const DESIGN_SITE_MEDIA: Record<string, { file: string; rev: number }> = {
  headerLogo: { file: "brand/logo-header.webp", rev: 3 },
  footerLogo: { file: "brand/logo-footer.webp", rev: 3 },
  heroPillarLeft: { file: "home/pillar-left.webp", rev: 2 },
  heroPillarRight: { file: "home/pillar-right.webp", rev: 2 },
  heroRelief: { file: "home/hero-relief.webp", rev: 1 },
  heroFeature: { file: "home/hero-feature.webp", rev: 1 },
  heroVideo: { file: "home/hero.mp4", rev: 2 },
  heroPoster: { file: "home/hero-poster.webp", rev: 2 },
  homeCraft: { file: "home/craft-carver.webp", rev: 2 },
  aboutHero: { file: "home/craft-carver.webp", rev: 2 },
  aboutStep2: { file: "about/step-draw.webp", rev: 2 },
  aboutStep3: { file: "home/craft-carver.webp", rev: 2 },
  aboutStep4: { file: "about/step-finish.webp", rev: 2 },
  contactWorkshop: { file: "home/craft-carver.webp", rev: 2 },
  homeFaq: { file: "home/faq-carver.webp", rev: 1 },
  homeInstagram1: { file: "home/ig-mandir.webp", rev: 1 },
  homeInstagram2: { file: "home/ig-apsara.webp", rev: 1 },
  homeInstagram3: { file: "home/ig-temple.webp", rev: 1 },
  homeReel1: { file: "home/reel-shavings.mp4", rev: 1 },
  homeReel2: { file: "home/reel-angles.mp4", rev: 1 },
};

export function siteMediaKey(slot: string, file: string, rev = 1) {
  const ext = file.split(".").pop();
  return rev > 1 ? `site/${slot}-v${rev}.${ext}` : `site/${slot}.${ext}`;
}

/** True when `key` is a design default for `slot` (any revision), not an admin's own upload. */
export function isDesignMediaKey(slot: string, key: string) {
  return key.startsWith("site/") && new RegExp(`^site/${slot}(-v\\d+)?\\.[a-z0-9]+$`).test(key);
}
