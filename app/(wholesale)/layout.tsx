import { SiteFooter } from "@/components/site/footer";
import { WholesaleHeader } from "@/components/wholesale/wholesale-header";
import { requireBuyerPage } from "@/lib/auth/buyer";
import { quoteListCount } from "@/lib/services/quotes";
import { getSiteSettings } from "@/lib/services/settings";

export const instant = false;

export default async function WholesaleLayout({ children }: LayoutProps<"/">) {
  const buyer = await requireBuyerPage();
  const [settings, count] = await Promise.all([getSiteSettings(), quoteListCount(buyer.id)]);
  return (
    <>
      <WholesaleHeader
        businessName={buyer.businessName}
        quoteCount={count}
        logo={settings.images.headerLogo}
      />
      <main id="main" className="flex-1">
        {children}
      </main>
      <div className="print:hidden">
        <SiteFooter
          contact={settings.contact}
          social={settings.social}
          logo={settings.images.footerLogo}
        />
      </div>
    </>
  );
}
