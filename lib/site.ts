export type NavLink = { label: string; href: string };
export type NavItem = NavLink | { label: string; children: NavLink[] };

export const site = {
  brand: "Laxmi Wood Carving",
  shortBrand: "VK",
  tagline: "Crafted for a Better Tomorrow",
  description:
    "Premium plywood, hand-carved woodwork and made-to-order pieces from our workshop in Chennai.",
  copyrightYear: 2026,
} as const;

export const mainNav: NavItem[] = [
  { label: "Masterpieces", href: "/products?tag=premium" },
  {
    label: "Carvings",
    children: [
      { label: "Doors & door panels", href: "/products?category=doors" },
      { label: "Wall panels", href: "/products?category=wall-panels" },
      { label: "Pooja mandirs", href: "/products?category=pooja-mandirs" },
      { label: "Deity carvings", href: "/products?category=deity-carvings" },
      { label: "Pillars & brackets", href: "/products?category=pillars-brackets" },
    ],
  },
  {
    label: "Custom-Made",
    children: [
      { label: "Furnished — ready to ship", href: "/custom-made/furnished" },
      { label: "Semi-Furnished — polish optional", href: "/custom-made/semi-furnished" },
      { label: "Free Order — your design", href: "/custom-made/free-order" },
    ],
  },
  {
    label: "Plywood",
    children: [
      { label: "BWP marine plywood", href: "/products?category=plywood&q=marine" },
      { label: "MR commercial plywood", href: "/products?category=plywood&q=MR" },
      { label: "BWR calibrated plywood", href: "/products?category=plywood&q=BWR" },
      { label: "Teak veneers", href: "/products?category=veneers" },
    ],
  },
  { label: "Wholesale", href: "/wholesale/login" },
  { label: "Track Order", href: "/track" },
];

export const footerNav: { title: string; links: NavLink[] }[] = [
  {
    title: "Main menu",
    links: [
      { label: "Home", href: "/" },
      { label: "About us", href: "/about" },
      { label: "Track order", href: "/track" },
      { label: "Shipping policy", href: "/shipping-policy" },
      { label: "Return policy", href: "/return-policy" },
      { label: "Contact us", href: "/contact" },
      { label: "Staff login", href: "/staff/login" },
    ],
  },
  {
    title: "Catalogue",
    links: [
      { label: "Doors & door panels", href: "/products?category=doors" },
      { label: "Wall panels", href: "/products?category=wall-panels" },
      { label: "Pooja mandirs", href: "/products?category=pooja-mandirs" },
      { label: "Deity carvings", href: "/products?category=deity-carvings" },
      { label: "Plywood & veneers", href: "/products?category=plywood" },
      { label: "Custom orders", href: "/custom-made/free-order" },
      { label: "Wholesale", href: "/wholesale/login" },
    ],
  },
];

export function whatsappWithText(href: string, text: string) {
  return `${href}${href.includes("?") ? "&" : "?"}text=${encodeURIComponent(text)}`;
}
