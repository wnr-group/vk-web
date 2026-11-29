import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { Container } from "@/components/ui/primitives";
import { Table, Td, Th } from "@/components/ui/table";
import { requireBuyerPage } from "@/lib/auth/buyer";
import { getMyQuote } from "@/lib/services/quotes";
import { QUOTE_STATUS_LABELS, QUOTE_STATUS_TONE } from "@/lib/wholesale";

export const instant = false;

export const metadata: Metadata = { title: "Quote request sent", robots: { index: false } };

export default async function SentPage({ searchParams }: PageProps<"/wholesale/quote/sent">) {
  const buyer = await requireBuyerPage();
  const { no } = await searchParams;
  if (typeof no !== "string" || !/^QR-\d{4,}$/.test(no)) notFound();
  const quote = await getMyQuote(buyer.id, no);
  if (!quote) notFound();
  return (
    <Container className="flex justify-center pt-14 pb-[88px]">
      <div className="flex w-full max-w-[760px] flex-col gap-[22px]">
        <div className="flex flex-col items-center gap-3.5 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-success text-white">
            <Icon name="check" size="l" />
          </span>
          <h1 className="text-[30px] sm:text-[36px]">Quote request {quote.quoteNo} sent</h1>
          <p className="text-[17px] text-muted">
            VK has your request and will reply with prices, usually within 1 working day. A copy has
            been emailed to {buyer.email}.
          </p>
          <Chip tone={QUOTE_STATUS_TONE[quote.status]}>
            Status: {QUOTE_STATUS_LABELS[quote.status]}
          </Chip>
        </div>
        <Card className="overflow-x-auto">
          <Table>
            <caption className="border-b border-line px-4 py-3.5 text-left font-bold">
              What you asked for
            </caption>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>Quantity</Th>
                <Th>Price</Th>
              </tr>
            </thead>
            <tbody>
              {quote.items.map((i) => (
                <tr key={i.id}>
                  <Td className="font-semibold">{i.name}</Td>
                  <Td>
                    {i.quantity} {i.unit ?? ""}
                  </Td>
                  <Td className="text-muted">Awaiting quote</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href={`/wholesale/quotes?no=${quote.quoteNo}`}>
            View my quote requests
          </ButtonLink>
          <ButtonLink href="/wholesale" variant="line">
            Back to catalogue
          </ButtonLink>
        </div>
      </div>
    </Container>
  );
}
