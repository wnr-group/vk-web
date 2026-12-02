import Link from "next/link";
import { CartLink } from "@/components/shop/cart-link";
import { ButtonLink } from "@/components/ui/button";
import type { Contact } from "@/lib/validation/settings";
import { BrandLogo } from "./brand-logo";
import { DesktopNav } from "./desktop-nav";
import { HeaderShell } from "./header-shell";
import { MobileMenu } from "./mobile-menu";

/** Frosted cream header from the v4 design: logo, five links, wholesale, cart and Track order. */
export function SiteHeader({ contact }: { contact: Contact }) {
  return (
    <HeaderShell>
      <BrandLogo />
      <DesktopNav />
      <div className="flex shrink-0 items-center justify-end gap-1.5 nav:min-w-[260px]">
        <Link
          href="/wholesale/login"
          className="nav-underline mr-2.5 py-1.5 text-sm text-muted no-underline transition-colors duration-300 hover:text-bark max-sm:hidden"
        >
          Wholesale
        </Link>
        <CartLink className="relative inline-flex size-10 items-center justify-center rounded-full text-bark no-underline transition-colors duration-300 hover:bg-gold-soft" />
        <ButtonLink href="/track" className="ml-2 h-11 shrink-0 max-sm:hidden">
          Track order
        </ButtonLink>
        <MobileMenu contact={contact} />
      </div>
    </HeaderShell>
  );
}
