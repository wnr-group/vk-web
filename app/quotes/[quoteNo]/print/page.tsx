import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrintButton } from "@/components/ui/print-button";
import { QuoteLinesTable } from "@/components/wholesale/quote-lines";
import { getCurrentBuyer } from "@/lib/auth/buyer";
import { getCurrentStaff } from "@/lib/auth/staff";
import { formatDate } from "@/lib/dates";
import { formatRupeesExact } from "@/lib/format";
import { getQuote } from "@/lib/services/quotes";
import { getShopSettings } from "@/lib/services/shop";
import { QUOTE_STATUS_LABELS } from "@/lib/wholesale";

export const metadata: Metadata = { title: "Quotation", robots: { index: false } };

export default function Page(props: PageProps<"/quotes/[quoteNo]/print">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto my-10 h-[700px] max-w-[860px] animate-pulse rounded-xl bg-line" />
      }
    >
      <PrintQuote {...props} />
    </Suspense>
  );
}

async function PrintQuote({ params }: PageProps<"/quotes/[quoteNo]/print">) {
  const { quoteNo } = await params;
  const [quote, buyer, staff, shop] = await Promise.all([
    getQuote(quoteNo),
    getCurrentBuyer(),
    getCurrentStaff(),
    getShopSettings(),
  ]);
  if (!quote) notFound();
  const isAdmin = staff?.role === "ADMIN";
  if (!isAdmin && buyer?.id !== quote.buyerId) notFound();
  if (!isAdmin && !quote.pricesSentAt) notFound();
  const priced = Boolean(quote.pricesSentAt) || isAdmin;

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-6 px-4 py-10 print:max-w-none print:p-0">
      <div className="flex justify-end print:hidden">
        <PrintButton label="Print / save as PDF" />
      </div>
      <article className="flex flex-col gap-6 rounded-xl border border-line bg-white p-8 text-sm print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex flex-col gap-1">
            <span className="font-serif text-2xl font-semibold text-wood">{shop.legalName}</span>
            <span className="max-w-[340px] text-muted">{shop.address}</span>
            {shop.gstin && <span>GSTIN: {shop.gstin}</span>}
          </div>
          <div className="flex flex-col items-end gap-1 text-right">
            <h1 className="font-serif text-[26px]">Quotation</h1>
            <span>
              No. <strong>{quote.quoteNo}</strong> · {QUOTE_STATUS_LABELS[quote.status]}
            </span>
            <span>Date: {formatDate(quote.quotedAt ?? quote.sentAt ?? quote.createdAt)}</span>
            {quote.validUntil && <span>Valid till: {formatDate(quote.validUntil)}</span>}
          </div>
        </header>
        <section className="rounded-lg bg-linen p-4">
          <span className="text-xs font-semibold tracking-wide text-muted uppercase">For</span>
          <div className="font-semibold">{quote.buyer.businessName}</div>
          <div>
            {quote.buyer.contactName} · {quote.buyer.cityState}
          </div>
          {quote.buyer.gstin && <div>GSTIN: {quote.buyer.gstin}</div>}
          {quote.deliveryLocation && <div>Delivery: {quote.deliveryLocation}</div>}
        </section>
        <div className="overflow-x-auto">
          <QuoteLinesTable lines={quote.items} priced={priced} />
        </div>
        <div className="ml-auto flex w-full max-w-[320px] justify-between border-t border-line pt-2 text-base font-bold">
          <span>Quoted total</span>
          <span>{quote.total != null ? formatRupeesExact(quote.total) : "—"}</span>
        </div>
        {quote.adminNote && (
          <p className="whitespace-pre-line">
            <strong>Note:</strong> {quote.adminNote}
          </p>
        )}
        <footer className="border-t border-line pt-4 text-xs text-muted">
          Prices are for this buyer only. VK confirms the order with you directly.
        </footer>
      </article>
    </div>
  );
}
