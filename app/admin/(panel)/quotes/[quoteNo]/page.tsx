import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ConvertQuoteButton,
  QuoteReplyForm,
  QuoteStatusButtons,
} from "@/components/admin/quote-controls";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { QuoteLinesTable } from "@/components/wholesale/quote-lines";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { requireAdminPage } from "@/lib/auth/staff";
import { formatDate, formatRelative } from "@/lib/dates";
import { formatBytes } from "@/lib/files";
import { formatIndianMobile } from "@/lib/phone";
import { getQuote } from "@/lib/services/quotes";
import {
  BUYER_STATUS_LABELS,
  BUYER_STATUS_TONE,
  QUOTE_STATUS_LABELS,
  QUOTE_STATUS_TONE,
  REPLY_CHANNEL_LABELS,
} from "@/lib/wholesale";

export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/admin/quotes/[quoteNo]">): Promise<Metadata> {
  return { title: (await params).quoteNo };
}

export default async function QuoteDetailPage({ params }: PageProps<"/admin/quotes/[quoteNo]">) {
  await requireAdminPage();
  const { quoteNo } = await params;
  const quote = await getQuote(quoteNo, "editor");
  if (!quote) notFound();
  const received = quote.sentAt ?? quote.createdAt;

  return (
    <>
      <PageHeader
        back={{ href: "/admin/quotes", label: "Quotes" }}
        title={
          <span className="flex flex-wrap items-center gap-2.5">
            {quote.quoteNo}
            <Chip tone={QUOTE_STATUS_TONE[quote.status]}>{QUOTE_STATUS_LABELS[quote.status]}</Chip>
          </span>
        }
        subtitle={`Received ${formatRelative(received)
          .replace(/^Today/, "today")
          .replace(
            /^Yesterday/,
            "yesterday",
          )} · emailed to VK${quote.quotedBy ? ` · quoted by ${quote.quotedBy.name}` : ""}`}
        actions={
          <QuoteStatusButtons
            quoteNo={quote.quoteNo!}
            status={quote.status}
            locked={Boolean(quote.order)}
          />
        }
      />
      <PageBody className="flex-row flex-wrap items-start">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          {quote.order ? (
            <Card className="flex flex-col gap-2 p-5 text-sm">
              <h2 className="text-[19px]">Prices sent</h2>
              <p className="text-muted">
                This quote became order {quote.order.orderNo}, so its prices and status are locked.
              </p>
              <div className="overflow-x-auto rounded-[10px] border border-line">
                <QuoteLinesTable lines={quote.items} priced />
              </div>
            </Card>
          ) : (
            <QuoteReplyForm
              quoteNo={quote.quoteNo!}
              items={quote.items}
              buyerNote={quote.buyerNote}
              note={quote.adminNote ?? ""}
              validUntil={quote.validUntil ? quote.validUntil.toISOString().slice(0, 10) : ""}
              sendVia={quote.sendVia}
            />
          )}
          <Card className="flex flex-col gap-2.5 p-5 text-sm">
            <h2 className="text-[19px]">Request</h2>
            <dl className="m-0 grid grid-cols-[140px_1fr] gap-x-3 gap-y-1.5">
              <dt className="text-muted">Delivery location</dt>
              <dd className="m-0">{quote.deliveryLocation ?? "—"}</dd>
              <dt className="text-muted">Required by</dt>
              <dd className="m-0">{quote.requiredBy ? formatDate(quote.requiredBy) : "—"}</dd>
              <dt className="text-muted">Reply on</dt>
              <dd className="m-0">{REPLY_CHANNEL_LABELS[quote.replyChannel]}</dd>
              <dt className="text-muted">BOQ / drawing</dt>
              <dd className="m-0 flex flex-col gap-1">
                {quote.attachments.length === 0
                  ? "None attached"
                  : quote.attachments.map((a) => (
                      <a
                        key={a.id}
                        href={`/api/files/${a.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {a.fileName} · {formatBytes(a.sizeBytes)}
                      </a>
                    ))}
              </dd>
            </dl>
          </Card>
        </div>

        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          {(quote.status === "WON" || quote.order) && (
            <Card className="flex flex-col gap-2.5 border-success-line bg-success-soft p-5 text-sm">
              <h2 className="text-[19px]">Into production</h2>
              {quote.order ? (
                <>
                  <span>
                    Order <strong>{quote.order.orderNo}</strong> was created from this quote.
                  </span>
                  <Link
                    href={`/admin/orders/${quote.order.orderNo}#work`}
                    className={buttonClass({ variant: "line", size: "sm" })}
                  >
                    Open order {quote.order.orderNo}
                  </Link>
                </>
              ) : (
                <>
                  <span>
                    Turn this won quote into a workshop order with the same lines and prices.
                  </span>
                  <ConvertQuoteButton quoteNo={quote.quoteNo!} />
                </>
              )}
            </Card>
          )}
          <Card className="flex flex-col gap-2 p-5 text-sm">
            <h2 className="mb-1 text-[19px]">Buyer</h2>
            <div className="flex flex-wrap items-center gap-2">
              <strong>{quote.buyer.businessName}</strong>
              <Chip tone={BUYER_STATUS_TONE[quote.buyer.status]}>
                {quote.buyer.status === "APPROVED"
                  ? "Approved buyer"
                  : BUYER_STATUS_LABELS[quote.buyer.status]}
              </Chip>
            </div>
            <span>
              {quote.buyer.contactName} · {formatIndianMobile(quote.buyer.mobile)}
            </span>
            <span className="break-all">{quote.buyer.email}</span>
            <span className="text-muted">
              {quote.buyer.gstin ? `GSTIN ${quote.buyer.gstin}` : "GSTIN not given"} ·{" "}
              {quote.buyer.cityState}
            </span>
            <Link
              href={`/admin/buyers?q=${encodeURIComponent(quote.buyer.email)}`}
              className="font-semibold"
            >
              View buyer profile →
            </Link>
            <Link href={`/quotes/${quote.quoteNo}/print`} target="_blank" className="font-semibold">
              Printable quote →
            </Link>
          </Card>
          <Card className="flex flex-col gap-2 p-5 text-sm">
            <h2 className="mb-1 text-[19px]">Past requests</h2>
            {quote.past.length === 0 ? (
              <span className="text-muted">This is the buyer’s first request.</span>
            ) : (
              quote.past.map((p) => (
                <Link
                  key={p.quoteNo}
                  href={`/admin/quotes/${p.quoteNo}`}
                  className="flex items-center justify-between gap-2 text-espresso no-underline"
                >
                  <span>
                    {p.quoteNo} · {formatDate(p.sentAt ?? p.createdAt)}
                  </span>
                  <Chip tone={QUOTE_STATUS_TONE[p.status]}>{QUOTE_STATUS_LABELS[p.status]}</Chip>
                </Link>
              ))
            )}
          </Card>
        </aside>
      </PageBody>
    </>
  );
}
