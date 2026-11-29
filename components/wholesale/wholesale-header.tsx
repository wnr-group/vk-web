import { buyerLogoutAction } from "@/app/(site)/wholesale/actions";
import { AnnouncementBar } from "@/components/site/announcement-bar";
import { BrandLogo } from "@/components/site/brand-logo";
import { HeaderShell } from "@/components/site/header-shell";
import { Button, ButtonLink } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import type { BannerView } from "@/lib/services/content";
import type { Contact } from "@/lib/validation/settings";
import { WholesaleNav } from "./wholesale-nav";

export function WholesaleHeader({
  logoUrl,
  businessName,
  quoteCount,
  ticker,
  contact,
}: {
  logoUrl: string | null;
  businessName: string;
  quoteCount: number;
  ticker: BannerView[];
  contact: Contact;
}) {
  return (
    <div className="print:hidden">
      <AnnouncementBar items={ticker} contact={contact} />
      <HeaderShell>
        <BrandLogo logoUrl={logoUrl} />
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <WholesaleNav />
          <div className="flex flex-wrap items-center gap-2.5">
            <Chip tone="gold" className="max-w-[260px] truncate">
              Wholesale · {businessName}
            </Chip>
            <ButtonLink href="/wholesale/quote" size="sm">
              Quote list ({quoteCount})
            </ButtonLink>
            <form action={buyerLogoutAction}>
              <Button type="submit" variant="line" size="sm">
                Log out
              </Button>
            </form>
          </div>
        </div>
      </HeaderShell>
    </div>
  );
}
