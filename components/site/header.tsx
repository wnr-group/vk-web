import Link from "next/link";
import { ArrowPill } from "@/components/ui/arrow-pill";
import { Icon } from "@/components/ui/icons";
import type { BannerView } from "@/lib/services/content";
import type { Contact } from "@/lib/validation/settings";
import { CartLink } from "@/components/shop/cart-link";
import { AnnouncementBar } from "./announcement-bar";
import { BrandLogo } from "./brand-logo";
import { DesktopNav } from "./desktop-nav";
import { HeaderShell } from "./header-shell";
import { MobileMenu } from "./mobile-menu";

const iconClass =
  "size-11 items-center justify-center rounded-full text-bark no-underline transition-colors hover:bg-sand-2";

export function SiteHeader({
  ticker,
  contact,
  logoUrl,
}: {
  ticker: BannerView[];
  contact: Contact;
  logoUrl: string | null;
}) {
  return (
    <>
      <AnnouncementBar items={ticker} contact={contact} />
      <HeaderShell>
        <BrandLogo logoUrl={logoUrl} />
        <DesktopNav />
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <Link
            href="/wholesale/login"
            aria-label="Wholesale account"
            className={`${iconClass} hidden sm:inline-flex nav:hidden 2xl:inline-flex`}
          >
            <Icon name="user" />
          </Link>
          <Link
            href="/products"
            aria-label="Search products"
            className={`${iconClass} inline-flex`}
          >
            <Icon name="search" />
          </Link>
          <CartLink className={`${iconClass} relative inline-flex`} />
          <ArrowPill href="/contact" tone="gold" className="ml-2.5 max-md:hidden">
            Get a Quote
          </ArrowPill>
          <MobileMenu contact={contact} />
        </div>
      </HeaderShell>
    </>
  );
}
