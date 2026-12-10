import { Suspense } from "react";
import { BackToTop } from "@/components/site/back-to-top";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { OffersBar } from "@/components/site/offers-bar";
import { RevealOnScroll } from "@/components/site/reveal-on-scroll";
import { getSiteSettings } from "@/lib/services/settings";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const settings = await getSiteSettings();
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-espresso focus:px-4 focus:py-2 focus:text-cream"
      >
        Skip to content
      </a>
      <RevealOnScroll />
      <Suspense fallback={null}>
        <OffersBar phone={settings.contact.phoneDisplay} />
      </Suspense>
      <SiteHeader contact={settings.contact} logo={settings.images.headerLogo} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter
        contact={settings.contact}
        social={settings.social}
        logo={settings.images.footerLogo}
      />
      <BackToTop />
    </>
  );
}
