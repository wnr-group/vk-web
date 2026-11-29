import Link from "next/link";
import { SearchField } from "@/components/admin/search-field";
import { EmptyState } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Table, Td, Th } from "@/components/ui/table";
import { formatRelative } from "@/lib/dates";
import { listQuotes, type QuoteListFilters } from "@/lib/services/quotes";
import { QUOTE_STATUS_LABELS, QUOTE_STATUS_TONE } from "@/lib/wholesale";
import { AutoSubmitSelect } from "./auto-submit-select";

const STATUSES = ["NEW", "QUOTED", "WON", "CLOSED"] as const;
const RANGES = { "": "All time", "30d": "Last 30 days", week: "This week" } as const;

export function parseQuoteFilters(
  sp: Record<string, string | string[] | undefined>,
): QuoteListFilters {
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  return {
    q: q || undefined,
    status: STATUSES.find((s) => s === sp.status),
    range: sp.range === "30d" || sp.range === "week" ? sp.range : undefined,
  };
}

export function quoteFilterQuery(f: QuoteListFilters) {
  const params = new URLSearchParams();
  if (f.q) params.set("q", f.q);
  if (f.status) params.set("status", f.status);
  if (f.range) params.set("range", f.range);
  return params.toString();
}

export async function QuotesTab({ filters }: { filters: QuoteListFilters }) {
  const { rows, byStatus } = await listQuotes(filters);
  const all = STATUSES.reduce((n, s) => n + (byStatus[s] ?? 0), 0);
  return (
    <>
      <form action="/admin/quotes" className="flex flex-wrap items-center gap-2.5" role="search">
        <SearchField
          label="Search quotes"
          placeholder="Search name, phone, product"
          defaultValue={filters.q}
        />
        <AutoSubmitSelect name="status" label="Status" defaultValue={filters.status ?? ""}>
          <option value="">All statuses ({all})</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {QUOTE_STATUS_LABELS[s]} ({byStatus[s] ?? 0})
            </option>
          ))}
        </AutoSubmitSelect>
        <AutoSubmitSelect name="range" label="Date" defaultValue={filters.range ?? ""}>
          {Object.entries(RANGES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </AutoSubmitSelect>
        <noscript>
          <button type="submit" className={buttonClass({ variant: "line", size: "sm" })}>
            Apply
          </button>
        </noscript>
      </form>
      {rows.length === 0 ? (
        <EmptyState
          title={
            filters.q || filters.status || filters.range
              ? "No quotes match"
              : "No quote requests yet"
          }
        >
          Approved wholesale buyers send Get Quote requests from their catalogue.
        </EmptyState>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Request</Th>
              <Th>Buyer</Th>
              <Th>Products</Th>
              <Th>Received</Th>
              <Th>Status</Th>
              <Th>
                <span className="sr-only">Action</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-highlight/60">
                <Td className="font-bold">
                  <Link href={`/admin/quotes/${r.quoteNo}`} className="text-gold-text">
                    {r.quoteNo}
                  </Link>
                </Td>
                <Td>
                  {r.businessName}
                  <div className="text-xs text-muted">{r.city}</div>
                </Td>
                <Td className="max-w-[320px] text-muted">{r.products}</Td>
                <Td className="whitespace-nowrap text-muted">{formatRelative(r.sentAt)}</Td>
                <Td>
                  <Chip tone={QUOTE_STATUS_TONE[r.status]}>{QUOTE_STATUS_LABELS[r.status]}</Chip>
                </Td>
                <Td>
                  <Link
                    href={`/admin/quotes/${r.quoteNo}`}
                    className={buttonClass({ variant: "line", size: "sm" })}
                  >
                    {r.status === "NEW" ? "Answer" : "Open"}
                  </Link>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}
