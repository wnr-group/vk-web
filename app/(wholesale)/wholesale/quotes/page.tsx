import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { Container } from "@/components/ui/primitives";
import { QuoteLinesTable } from "@/components/wholesale/quote-lines";
import { requireBuyerPage } from "@/lib/auth/buyer";
import { formatDate, formatRelative } from "@/lib/dates";
import { formatRupees } from "@/lib/format";
import { getMyQuote, listMyQuotes } from "@/lib/services/quotes";
import { getSiteSettings } from "@/lib/services/settings";
import { whatsappWithText } from "@/lib/site";
import {
  QUOTE_STATUS_ACCENT,
  QUOTE_STATUS_LABELS,
  QUOTE_STATUS_TONE,
  quoteSummary,
} from "@/lib/wholesale";

export const instant = false;

export const metadata: Metadata = { title: "My quote requests", robots: { index: false } };

function sentLabel(d: Date) {
  const text = formatRelative(d);
  return text.startsWith("Today") || text.startsWith("Yesterday") ? text.toLowerCase() : text;
}

export default async function MyQuotesPage({ searchParams }: PageProps<"/wholesale/quotes">) {
  const buyer = await requireBuyerPage();
  const { no } = await searchParams;
  const [quotes, { contact }] = await Promise.all([listMyQuotes(buyer.id), getSiteSettings()]);
  const selectedNo =
    typeof no === "string" && quotes.some((q) => q.quoteNo === no) ? no : quotes[0]?.quoteNo;
  const selected = selectedNo ? await getMyQuote(buyer.id, selectedNo) : null;
  const priced = selected ? selected.status !== "NEW" : false;
  const expired =
    selected?.validUntil && selected.validUntil < new Date(new Date().toISOString().slice(0, 10));

  return (
    <Container className="flex flex-col gap-[22px] pt-9 pb-[88px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[30px] sm:text-[36px]">My quote requests</h1>
          <p className="mt-1.5 text-muted">Every Get Quote you’ve sent, and VK’s reply.</p>
        </div>
        <ButtonLink href="/wholesale">New quote request</ButtonLink>
      </div>
      {quotes.length === 0 ? (
        <Card className="flex flex-col items-center gap-3.5 px-6 py-14 text-center">
          <h2 className="text-2xl">No quote requests yet</h2>
          <p className="text-muted">
            Add products to your quote list and send a Get Quote request.
          </p>
          <ButtonLink href="/wholesale">Browse the catalogue</ButtonLink>
        </Card>
      ) : (
        <div className="flex flex-wrap items-start gap-6">
          <nav
            aria-label="Quote requests"
            className="max-w-[460px] flex-[1_1_380px] overflow-hidden rounded-xl border border-line bg-card max-md:max-w-none"
          >
            {quotes.map((q) => {
              const on = q.quoteNo === selectedNo;
              return (
                <Link
                  key={q.id}
                  href={`/wholesale/quotes?no=${q.quoteNo}`}
                  aria-current={on ? "true" : undefined}
                  className="flex flex-col gap-1.5 border-b border-l-4 border-b-[#EFE5D6] px-[18px] py-4 text-espresso no-underline"
                  style={{
                    borderLeftColor: on ? QUOTE_STATUS_ACCENT[q.status] : "transparent",
                    background: on ? "#FFF7E6" : undefined,
                  }}
                >
                  <span className="flex justify-between gap-2">
                    <strong>{q.quoteNo}</strong>
                    <Chip tone={QUOTE_STATUS_TONE[q.status]}>{QUOTE_STATUS_LABELS[q.status]}</Chip>
                  </span>
                  <span className="text-sm text-muted">{q.summary}</span>
                  <span className="text-xs text-muted">Sent {sentLabel(q.sentAt)}</span>
                </Link>
              );
            })}
          </nav>
          {selected && (
            <Card className="flex min-w-0 flex-[999_1_520px] flex-col gap-[18px] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl">{selected.quoteNo}</h2>
                  <span className="text-sm text-muted">
                    Sent {sentLabel(selected.sentAt ?? selected.createdAt)} ·{" "}
                    {quoteSummary(selected.items.map((i) => i.name))}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {expired && selected.status === "QUOTED" && <Chip tone="mute">Expired</Chip>}
                  <Chip tone={QUOTE_STATUS_TONE[selected.status]} className="text-[13px]">
                    {QUOTE_STATUS_LABELS[selected.status]}
                  </Chip>
                </div>
              </div>
              {priced ? (
                <div className="flex flex-col gap-1 rounded-[10px] border border-[#E9CF9B] bg-[#FBF1DC] px-4 py-3.5 text-sm">
                  <strong>VK’s note</strong>
                  {selected.adminNote && (
                    <span className="whitespace-pre-line">{selected.adminNote}</span>
                  )}
                  {selected.validUntil && (
                    <span>
                      {expired ? "Expired on" : "Valid till"} {formatDate(selected.validUntil)}.
                    </span>
                  )}
                </div>
              ) : (
                <div className="rounded-[10px] bg-chip-info px-4 py-3.5 text-sm text-[#1D3F63]">
                  VK is preparing your prices. You’ll get an email and WhatsApp message when they’re
                  ready.
                </div>
              )}
              <div className="overflow-x-auto rounded-[10px] border border-line">
                <QuoteLinesTable lines={selected.items} priced={priced} />
              </div>
              {priced && (
                <>
                  <div className="flex items-baseline justify-between px-1">
                    <span className="font-bold">Quoted total</span>
                    <span className="font-serif text-[26px] font-bold text-wood">
                      {selected.total != null ? formatRupees(selected.total) : "—"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <ButtonLink
                      variant="whatsapp"
                      target="_blank"
                      rel="noopener"
                      href={whatsappWithText(
                        contact.whatsappHref,
                        `Hello VK, ${buyer.businessName} would like to confirm quote ${selected.quoteNo}.`,
                      )}
                    >
                      <Icon name="whatsapp" size="s" />
                      Confirm on WhatsApp
                    </ButtonLink>
                    <ButtonLink href={contact.phoneHref} variant="line">
                      Call VK
                    </ButtonLink>
                    <ButtonLink
                      href={`/quotes/${selected.quoteNo}/print`}
                      variant="line"
                      target="_blank"
                    >
                      <Icon name="download" size="s" />
                      Download PDF
                    </ButtonLink>
                  </div>
                  <p className="text-sm text-muted">
                    Online cart and payment are not used for wholesale — VK confirms the order with
                    you directly.
                  </p>
                </>
              )}
            </Card>
          )}
        </div>
      )}
    </Container>
  );
}
