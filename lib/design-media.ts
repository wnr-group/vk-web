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

export const DESIGN_SITE_MEDIA: Record<string, string> = {
  headerLogo: "brand/logo-header.webp",
  footerLogo: "brand/logo-footer.webp",
  heroPillarLeft: "home/pillar-left.webp",
  heroPillarRight: "home/pillar-right.webp",
  heroBeam: "home/beam.webp",
  homeCraft: "home/craft-carver.webp",
  homeFaq: "home/faq-carver.webp",
  homeInstagram1: "home/ig-mandir.webp",
  homeInstagram2: "home/ig-apsara.webp",
  homeInstagram3: "home/ig-temple.webp",
  homeReel1: "home/reel-shavings.mp4",
  homeReel2: "home/reel-angles.mp4",
};

export function siteMediaKey(slot: string, file: string) {
  return `site/${slot}.${file.split(".").pop()}`;
}
