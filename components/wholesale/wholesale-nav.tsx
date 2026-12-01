"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home", match: (p: string) => p === "/" },
  {
    href: "/wholesale",
    label: "Wholesale catalogue",
    match: (p: string) => p === "/wholesale" || p.startsWith("/wholesale/products"),
  },
  {
    href: "/wholesale/quotes",
    label: "My quote requests",
    match: (p: string) => p.startsWith("/wholesale/quotes"),
  },
  { href: "/contact", label: "Contact", match: () => false },
];

export function WholesaleNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Wholesale" className="flex flex-wrap gap-x-8 gap-y-1">
      {LINKS.map((l) => {
        const on = l.match(pathname);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={on ? "page" : undefined}
            className={clsx(
              "nav-underline py-1.5 text-sm no-underline transition-colors duration-300 hover:text-bark",
              on ? "text-bark" : "text-muted",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
