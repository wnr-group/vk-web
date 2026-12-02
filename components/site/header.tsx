import Link from "next/link";
import { CartLink } from "@/components/shop/cart-link";
import type { Contact } from "@/lib/validation/settings";
import { BrandLogo } from "./brand-logo";
import { DesktopNav } from "./desktop-nav";
import { HeaderShell } from "./header-shell";
import { MobileMenu } from "./mobile-menu";

/** Frosted cream header from the v4 design: logo, five links, wholesale, cart and Track order. */
export function SiteHeader({ contact, logo }: { contact: Contact; logo: string | null }) {
  return (
    <HeaderShell>
      <BrandLogo src={logo} />
      <DesktopNav />
      <div className="flex shrink-0 items-center justify-end gap-1.5 nav:min-w-[260px]">
        <Link
          href="/wholesale/login"
          className="nav-underline mr-2.5 py-1.5 text-sm text-muted no-underline transition-colors duration-300 hover:text-bark max-sm:hidden"
        >
          Wholesale
        </Link>
        <CartLink className="relative inline-flex size-10 items-center justify-center rounded-full text-bark no-underline transition-colors duration-300 hover:bg-gold-soft" />
        <Link
          href="/track"
          className="ml-2 inline-flex h-11 items-center justify-center rounded-full bg-wood px-6 text-sm font-medium whitespace-nowrap text-cream no-underline transition-[background-color,transform,box-shadow] duration-300 hover:-translate-y-px hover:bg-espresso hover:shadow-[0_10px_24px_rgba(73,53,38,.25)] max-sm:hidden"
        >
          Track order
        </Link>
        <MobileMenu contact={contact} />
      </div>
    </HeaderShell>
  );
}
