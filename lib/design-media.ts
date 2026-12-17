export function catalogueImageKey(piece: number, photo: number) {
  return `products/lwc-p${String(piece).padStart(3, "0")}-${photo}.webp`;
}

/**
 * Photos copied from the store (woodencarvings.in) at the sizes it serves: a 720px copy for
 * cards and grids, and the full 1800px copy for the product page and the full-screen viewer.
 */
export function storePhotoKey(piece: number, photo: number, size: "card" | "full" = "card") {
  const base = `products/store/p${String(piece).padStart(3, "0")}-${photo}`;
  return size === "full" ? `${base}-full.webp` : `${base}.webp`;
}

/** The large copy of a product photo, when one exists; otherwise the key itself. */
export function fullSizeKey(key: string) {
  return /^products\/store\/p\d{3}-\d+\.webp$/.test(key)
    ? key.replace(/\.webp$/, "-full.webp")
    : key;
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

/**
 * Design artwork for each site image slot (files in tests/seed-images). Bump `rev` when the design
 * replaces a file: the next deploy uploads it under a new key and swaps it in, unless an admin
 * has uploaded their own image for that slot.
 */
export const DESIGN_SITE_MEDIA: Record<string, { file: string; rev: number }> = {
  headerLogo: { file: "brand/logo-header.webp", rev: 3 },
  footerLogo: { file: "brand/logo-footer.webp", rev: 3 },
  heroPillarLeft: { file: "home/pillar-left.webp", rev: 3 },
  heroPillarRight: { file: "home/pillar-right.webp", rev: 3 },
  heroBackdrop: { file: "home/hero-backdrop.webp", rev: 1 },
  heroSlide1: { file: "home/hero-radha-krishna.webp", rev: 1 },
  heroSlide2: { file: "home/hero-ganesha-panel.webp", rev: 1 },
  heroSlide3: { file: "home/hero-horse-bracket.webp", rev: 1 },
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
