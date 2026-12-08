import { parsePageNumber } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { EnquiriesTab } from "@/components/admin/enquiries-tab";
import { parseQuoteFilters, QuotesTab, quoteFilterQuery } from "@/components/admin/quotes-tab";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { requireAdminPage } from "@/lib/auth/staff";
import { countNewEnquiries } from "@/lib/services/enquiries";
import { countNewQuotes } from "@/lib/services/quotes";

export const instant = false;

export const metadata: Metadata = { title: "Quotes & enquiries" };

function tabClass(active: boolean) {
  return `mr-5 inline-flex items-center gap-2 border-b-2 px-1 py-3 text-sm font-semibold no-underline ${active ? "border-gold text-espresso" : "border-transparent text-muted hover:text-espresso"}`;
}

export default async function QuotesPage({ searchParams }: PageProps<"/admin/quotes">) {
  await requireAdminPage();
  const sp = await searchParams;
  const tab = sp.tab === "enquiries" ? "enquiries" : "quotes";
  const [newQuotes, newEnquiries] = await Promise.all([countNewQuotes(), countNewEnquiries()]);
  const filters = parseQuoteFilters(sp);
  const q = typeof sp.q === "string" ? sp.q : "";
  const exportHref =
    tab === "quotes"
      ? `/api/admin/quotes/export?${quoteFilterQuery(filters)}`
      : `/api/admin/enquiries/export?${new URLSearchParams({ ...(q ? { q } : {}), ...(typeof sp.status === "string" ? { status: sp.status } : {}), ...(typeof sp.range === "string" ? { range: sp.range } : {}) })}`;

  return (
    <>
      <PageHeader
        title="Quotes & enquiries"
        subtitle="Every request is saved here and emailed to VK"
        actions={
          <a href={exportHref} className={buttonClass({ variant: "line", size: "sm" })}>
            Export Excel / CSV
          </a>
        }
      >
        <nav aria-label="Type" className="flex">
          <Link
            href="/admin/quotes"
            aria-current={tab === "quotes" ? "page" : undefined}
            className={tabClass(tab === "quotes")}
          >
            Wholesale quotes{" "}
            <Chip tone="info" className="px-2 py-px">
              {newQuotes} new
            </Chip>
          </Link>
          <Link
            href="/admin/quotes?tab=enquiries"
            aria-current={tab === "enquiries" ? "page" : undefined}
            className={tabClass(tab === "enquiries")}
          >
            Enquiries &amp; contact form{" "}
            <Chip tone="info" className="px-2 py-px">
              {newEnquiries} new
            </Chip>
          </Link>
        </nav>
      </PageHeader>
      <PageBody>
        {tab === "quotes" ? (
          <QuotesTab filters={filters} />
        ) : (
          <EnquiriesTab
            q={q}
            statusParam={typeof sp.status === "string" ? sp.status : undefined}
            rangeParam={typeof sp.range === "string" ? sp.range : undefined}
            page={parsePageNumber(sp.page)}
          />
        )}
      </PageBody>
    </>
  );
}
