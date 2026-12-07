export type NavLink = { label: string; href: string };
export type NavItem = NavLink | { label: string; children: NavLink[] };

/**
 * Brand artwork sizes. The logos themselves are site image slots (Admin → Content):
 * `headerLogo` is the bronze logo for light backgrounds, `footerLogo` the gold one for dark.
 */
export const logos = {
  /** Arch, kalash and wordmark in bronze. 522×327, transparent. */
  light: { width: 522, height: 327 },
  /** The same logo in gold. 436×349, transparent. */
  dark: { width: 436, height: 349 },
  /** Link-preview image: the logo centred on cream (public/brand). */
  og: { src: "/brand/og.jpg", width: 1200, height: 630 },
} as const;

export const site = {
  brand: "Lakshmi Wood Carvings",
  shortBrand: "VK",
  tagline: "Crafted for a Better Tomorrow",
  /** Year the workshop was founded. */
  since: 1974,
  description:
    "Premium plywood, hand-carved woodwork and made-to-order pieces from our workshop in Chennai, since 1974.",
  copyrightYear: 2026,
} as const;

export const mainNav: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Collection", href: "/products" },
  { label: "Custom-Made", href: "/custom-made" },
  { label: "About us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const footerNav: { title: string; links: NavLink[] }[] = [
  {
    title: "Quick links",
    links: [
      { label: "Home", href: "/" },
      { label: "Collection", href: "/products" },
      { label: "Custom-made", href: "/custom-made" },
      { label: "About us", href: "/about" },
      { label: "Track order", href: "/track" },
      { label: "Wholesale login", href: "/wholesale/login" },
      { label: "Staff login", href: "/staff/login" },
    ],
  },
];

export function whatsappWithText(href: string, text: string) {
  return `${href}${href.includes("?") ? "&" : "?"}text=${encodeURIComponent(text)}`;
}
