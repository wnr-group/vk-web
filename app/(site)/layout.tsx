import { BackToTop } from "@/components/site/back-to-top";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { getBanners } from "@/lib/services/content";
import { getSiteSettings } from "@/lib/services/settings";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const [settings, ticker] = await Promise.all([getSiteSettings(), getBanners("TICKER")]);
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-espresso focus:px-4 focus:py-2 focus:text-cream"
      >
        Skip to content
      </a>
      <SiteHeader ticker={ticker} contact={settings.contact} logoUrl={settings.images.logo} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter contact={settings.contact} social={settings.social} />
      <BackToTop />
    </>
  );
}
