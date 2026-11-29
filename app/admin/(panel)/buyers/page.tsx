import type { BuyerStatus } from "@prisma/client";
import type { Metadata } from "next";
import { BuyerStatusSelect, PendingBuyerActions } from "@/components/admin/buyer-controls";
import { SearchField } from "@/components/admin/search-field";
import { EmptyState, PageBody, PageHeader } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { PillLink } from "@/components/ui/pill";
import { Table, Td, Th } from "@/components/ui/table";
import { requireAdminPage } from "@/lib/auth/staff";
import { formatRelative } from "@/lib/dates";
import { formatIndianMobile } from "@/lib/phone";
import { listBuyers } from "@/lib/services/buyers";
import { BUSINESS_TYPE_LABELS, BUYER_STATUS_LABELS, BUYER_STATUS_TONE } from "@/lib/wholesale";

export const instant = false;

export const metadata: Metadata = { title: "Wholesale buyers" };

const TABLE_STATUSES = ["APPROVED", "ON_HOLD", "DEACTIVATED", "REJECTED"] as const;

function lastActive(d: Date | null) {
  if (!d) return "—";
  const text = formatRelative(d);
  return text.startsWith("Today") ? "Today" : text.startsWith("Yesterday") ? "Yesterday" : text;
}

function city(cityState: string) {
  return cityState.split(",")[0]?.trim() || cityState;
}

export default async function BuyersPage({ searchParams }: PageProps<"/admin/buyers">) {
  await requireAdminPage();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const status = TABLE_STATUSES.find((s) => s === sp.status) as BuyerStatus | undefined;
  const { pending, rows, byStatus } = await listBuyers({ q: q || undefined, status });
  const allCount = TABLE_STATUSES.reduce((n, s) => n + (byStatus[s] ?? 0), 0);
  const href = (next?: BuyerStatus) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (next) params.set("status", next);
    const s = params.toString();
    return s ? `/admin/buyers?${s}` : "/admin/buyers";
  };
  const exportHref = `/api/admin/buyers/export${href(status).replace("/admin/buyers", "")}`;

  return (
    <>
      <PageHeader
        title="Wholesale buyers"
        subtitle="Approve, hold or deactivate buyer accounts"
        actions={
          <a href={exportHref} className={buttonClass({ variant: "line", size: "sm" })}>
            Export CSV
          </a>
        }
      />
      <PageBody>
        <section aria-labelledby="pending-title" className="flex flex-col gap-3">
          <h2 id="pending-title" className="flex items-center gap-2 text-[19px]">
            Waiting for approval <Chip tone="warn">{pending.length}</Chip>
          </h2>
          {pending.length === 0 ? (
            <Card className="p-[18px] text-muted">All caught up — no applications waiting.</Card>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-3.5">
              {pending.map((b) => (
                <article
                  key={b.id}
                  aria-label={b.businessName}
                  className="flex flex-col gap-2.5 rounded-xl border border-l-4 border-line border-l-gold bg-card p-[18px]"
                >
                  <div className="flex justify-between gap-2.5">
                    <div className="flex flex-col">
                      <strong className="text-base">{b.businessName}</strong>
                      <span className="text-sm text-muted">
                        {BUSINESS_TYPE_LABELS[b.businessType]} · {b.cityState}
                      </span>
                    </div>
                    <span className="text-xs text-muted">
                      Applied {formatRelative(b.createdAt).replace(/, .*$/, "").toLowerCase()}
                    </span>
                  </div>
                  <dl className="m-0 grid grid-cols-[90px_1fr] gap-x-2.5 gap-y-1 text-sm">
                    <dt className="text-muted">Contact</dt>
                    <dd className="m-0">
                      {b.contactName} · {formatIndianMobile(b.mobile)}
                    </dd>
                    <dt className="text-muted">Email</dt>
                    <dd className="m-0 break-all">{b.email}</dd>
                    <dt className="text-muted">GSTIN</dt>
                    <dd className="m-0">{b.gstin ?? "Not given"}</dd>
                    <dt className="text-muted">Interested</dt>
                    <dd className="m-0">{b.interestNames.join(", ") || "—"}</dd>
                    {b.note && (
                      <>
                        <dt className="text-muted">Note</dt>
                        <dd className="m-0">{b.note}</dd>
                      </>
                    )}
                  </dl>
                  <PendingBuyerActions id={b.id} />
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <form action="/admin/buyers" className="flex flex-[1_1_260px]" role="search">
            {status && <input type="hidden" name="status" value={status} />}
            <SearchField
              label="Search buyers"
              defaultValue={q}
              placeholder="Search business, contact, phone, city"
            />
          </form>
          <nav aria-label="Buyer status" className="flex flex-wrap gap-2">
            <PillLink href={href()} active={!status}>
              All {allCount}
            </PillLink>
            {TABLE_STATUSES.map((s) => (
              <PillLink key={s} href={href(s)} active={status === s}>
                {BUYER_STATUS_LABELS[s]} {byStatus[s] ?? 0}
              </PillLink>
            ))}
          </nav>
        </div>

        {rows.length === 0 ? (
          <EmptyState title={q || status ? "No buyers match" : "No buyers yet"}>
            Approved buyers appear here once you approve an application.
          </EmptyState>
        ) : (
          <Card className="overflow-x-auto">
            <Table>
              <thead>
                <tr>
                  <Th>Business</Th>
                  <Th>Contact</Th>
                  <Th>City</Th>
                  <Th>Quotes (won)</Th>
                  <Th>Last active</Th>
                  <Th>Status</Th>
                  <Th>
                    <span className="sr-only">Actions</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.id}>
                    <Td className="font-semibold">
                      {b.businessName}
                      <div className="text-xs font-normal text-muted">
                        {BUSINESS_TYPE_LABELS[b.businessType]}
                      </div>
                    </Td>
                    <Td>
                      {b.contactName}
                      <div className="text-xs text-muted">{formatIndianMobile(b.mobile)}</div>
                    </Td>
                    <Td>{city(b.cityState)}</Td>
                    <Td>
                      {b.quotes} ({b.won})
                    </Td>
                    <Td className="text-muted">{lastActive(b.lastActiveAt)}</Td>
                    <Td>
                      <Chip tone={BUYER_STATUS_TONE[b.status]}>
                        {BUYER_STATUS_LABELS[b.status]}
                      </Chip>
                    </Td>
                    <Td>
                      <BuyerStatusSelect id={b.id} name={b.businessName} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        )}
        <p className="text-sm text-muted">
          Held or deactivated buyers can’t log in; they see a message asking them to contact VK.
          Their past quotes stay in the system.
        </p>
      </PageBody>
    </>
  );
}
