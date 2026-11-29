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
  { href: "/contact", label: "Contact VK", match: () => false },
];

export function WholesaleNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Wholesale" className="flex flex-wrap gap-x-6 gap-y-1">
      {LINKS.map((l) => {
        const on = l.match(pathname);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={on ? "page" : undefined}
            className={clsx(
              "border-b-2 py-1.5 text-[15px] font-medium no-underline",
              on ? "border-gold text-espresso" : "border-transparent text-bark hover:text-wood",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
