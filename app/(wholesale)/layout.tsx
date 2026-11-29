import { SiteFooter } from "@/components/site/footer";
import { WholesaleHeader } from "@/components/wholesale/wholesale-header";
import { requireBuyerPage } from "@/lib/auth/buyer";
import { getBanners } from "@/lib/services/content";
import { quoteListCount } from "@/lib/services/quotes";
import { getSiteSettings } from "@/lib/services/settings";

export const instant = false;

export default async function WholesaleLayout({ children }: LayoutProps<"/">) {
  const buyer = await requireBuyerPage();
  const [settings, count, ticker] = await Promise.all([
    getSiteSettings(),
    quoteListCount(buyer.id),
    getBanners("TICKER"),
  ]);
  return (
    <>
      <WholesaleHeader
        logoUrl={settings.images.logo}
        businessName={buyer.businessName}
        quoteCount={count}
        ticker={ticker}
        contact={settings.contact}
      />
      <main id="main" className="flex-1">
        {children}
      </main>
      <div className="print:hidden">
        <SiteFooter contact={settings.contact} social={settings.social} />
      </div>
    </>
  );
}
