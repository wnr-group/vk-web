import { buyerLogoutAction } from "@/app/(site)/wholesale/actions";
import { BrandLogo } from "@/components/site/brand-logo";
import { HeaderShell } from "@/components/site/header-shell";
import { Button, ButtonLink } from "@/components/ui/button";
import { WholesaleNav } from "./wholesale-nav";

export function WholesaleHeader({
  businessName,
  quoteCount,
  logo,
}: {
  businessName: string;
  quoteCount: number;
  logo: string | null;
}) {
  return (
    <div className="print:hidden">
      <HeaderShell>
        <BrandLogo src={logo} />
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <WholesaleNav />
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="max-w-[260px] truncate text-[10.5px] font-medium tracking-[.22em] text-gold-text uppercase">
              {businessName}
            </span>
            <ButtonLink href="/wholesale/quote" variant="dark" size="sm">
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
