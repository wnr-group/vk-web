import type { EnquiryStatus } from "@prisma/client";
import Link from "next/link";
import { AutoSubmitSelect } from "@/components/admin/auto-submit-select";
import { SearchField } from "@/components/admin/search-field";
import { EmptyState, Pagination } from "@/components/admin/ui";
import { Chip, enquiryStatusTone } from "@/components/ui/chip";
import { pillClass } from "@/components/ui/pill";
import { Table, Td, Th } from "@/components/ui/table";
import { formatRelative } from "@/lib/dates";
import { maskPhone } from "@/lib/phone";
import { listEnquiries } from "@/lib/services/enquiries";
import { ENQUIRY_STATUS_LABELS, ENQUIRY_TYPES } from "@/lib/validation/enquiry";

const STATUSES = ["NEW", "REPLIED", "CLOSED"] as const;

export async function EnquiriesTab({
  q,
  statusParam,
  rangeParam,
  page,
}: {
  q: string;
  statusParam?: string;
  rangeParam?: string;
  page: number;
}) {
  const status = STATUSES.find((s) => s === statusParam) as EnquiryStatus | undefined;
  const range = rangeParam === "30d" || rangeParam === "week" ? rangeParam : undefined;
  const result = await listEnquiries({ status, q, range, page });
  const href = (overrides: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams({ tab: "enquiries" });
    const merged = { status, q: q || undefined, range, page: undefined, ...overrides };
    for (const [k, v] of Object.entries(merged))
      if (v !== undefined && v !== "") params.set(k, String(v));
    return `/admin/quotes?${params}`;
  };
  const pill = (active: boolean) => pillClass(active);
  return (
    <>
      <form action="/admin/quotes" className="flex flex-wrap gap-2.5">
        <input type="hidden" name="tab" value="enquiries" />
        <AutoSubmitSelect name="range" label="Date" defaultValue={range ?? ""}>
          <option value="">All time</option>
          <option value="30d">Last 30 days</option>
          <option value="week">This week</option>
        </AutoSubmitSelect>
        <SearchField
          label="Search"
          placeholder="Search name, phone, product, ref"
          defaultValue={q}
        />
        {status && <input type="hidden" name="status" value={status} />}
        <button
          type="submit"
          className="min-h-10 cursor-pointer rounded-lg border border-line-strong bg-white px-4 text-sm font-semibold"
        >
          Search
        </button>
      </form>

      <nav aria-label="Status" className="flex flex-wrap gap-2">
        <Link
          href={href({ status: undefined })}
          aria-current={!status ? "true" : undefined}
          className={pill(!status)}
        >
          All{" "}
          <span className="opacity-70">
            {Object.values(result.byStatus).reduce((a, b) => a + (b ?? 0), 0)}
          </span>
        </Link>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={href({ status: s })}
            aria-current={status === s ? "true" : undefined}
            className={pill(status === s)}
          >
            {ENQUIRY_STATUS_LABELS[s]} <span className="opacity-70">{result.byStatus[s] ?? 0}</span>
          </Link>
        ))}
      </nav>

      {result.items.length === 0 ? (
        <EmptyState title={q || status ? "No enquiries match" : "No enquiries yet"}>
          {q || status
            ? "Try a different search or status."
            : "Enquiries from the contact form and product pages land here."}
        </EmptyState>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Ref</Th>
              <Th>From</Th>
              <Th>Type</Th>
              <Th>Message</Th>
              <Th>Received</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((e) => (
              <tr key={e.id} className="hover:bg-highlight/60">
                <Td className="font-bold">
                  <Link href={`/admin/enquiries/${e.refNo}`} className="text-gold-text">
                    {e.refNo}
                  </Link>
                </Td>
                <Td>
                  {e.name}
                  <div className="text-xs text-muted">{maskPhone(e.phone)}</div>
                </Td>
                <Td>{ENQUIRY_TYPES[e.type]}</Td>
                <Td className="max-w-[320px] text-muted">
                  <span className="line-clamp-2">
                    {e.productName ? `${e.productName} — ` : ""}
                    {e.message}
                  </span>
                </Td>
                <Td className="whitespace-nowrap text-muted">{formatRelative(e.createdAt)}</Td>
                <Td>
                  <Chip tone={enquiryStatusTone[ENQUIRY_STATUS_LABELS[e.status]]}>
                    {ENQUIRY_STATUS_LABELS[e.status]}
                  </Chip>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Pagination page={page} pageCount={result.pageCount} href={(p) => href({ page: p })} />
    </>
  );
}
