import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/primitives";
import { QuoteForm } from "@/components/wholesale/quote-form";
import { requireBuyerPage } from "@/lib/auth/buyer";
import { getQuoteList } from "@/lib/services/quotes";

export const instant = false;

export const metadata: Metadata = { title: "Get Quote", robots: { index: false } };

export default async function QuotePage() {
  const buyer = await requireBuyerPage();
  const list = await getQuoteList(buyer.id);
  return (
    <Container className="flex flex-col gap-[22px] pt-9 pb-[88px]">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/wholesale">Wholesale catalogue</Link> / Quote list
      </nav>
      <div>
        <h1 className="text-[30px] sm:text-[36px]">Get Quote</h1>
        <p className="mt-1.5 text-muted">
          Check products and quantities, add a note, and send. VK replies with prices — usually
          within 1 working day.
        </p>
      </div>
      {list.items.length === 0 ? (
        <Card className="flex flex-col items-center gap-3.5 px-6 py-14 text-center">
          <h2 className="text-2xl">Your quote list is empty</h2>
          <p className="text-muted">
            Add products from the wholesale catalogue to ask VK for prices.
          </p>
          <ButtonLink href="/wholesale">Browse the catalogue</ButtonLink>
        </Card>
      ) : (
        <QuoteForm
          key={list.items.map((i) => i.productId).join(",")}
          lines={list.items}
          businessName={buyer.businessName}
        />
      )}
    </Container>
  );
}
