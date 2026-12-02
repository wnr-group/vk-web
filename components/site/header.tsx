import Link from "next/link";
import { CartLink } from "@/components/shop/cart-link";
import { ButtonLink } from "@/components/ui/button";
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
      <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-[22px]">
        <Link
          href="/wholesale/login"
          className="nav-underline py-1.5 text-sm text-muted no-underline transition-colors duration-300 hover:text-bark max-sm:hidden"
        >
          Wholesale
        </Link>
        <span className="flex items-center gap-1">
          <CartLink className="relative inline-flex size-10 items-center justify-center rounded-full text-bark no-underline transition-colors duration-300 hover:bg-gold-soft" />
          <ButtonLink href="/track" className="ml-1.5 h-11 shrink-0 max-sm:hidden">
            Track order
          </ButtonLink>
        </span>
        <MobileMenu contact={contact} />
      </div>
    </HeaderShell>
  );
}
