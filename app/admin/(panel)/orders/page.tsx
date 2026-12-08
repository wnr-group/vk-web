import type { Metadata } from "next";
import { SearchField } from "@/components/admin/search-field";
import Link from "next/link";
import { EmptyState, PageBody, PageHeader, Pagination } from "@/components/admin/ui";
import { AutoSubmitForm } from "@/components/site/auto-submit";
import { buttonClass } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { Table, Td, Th } from "@/components/ui/table";
import { TabLink, Tabs } from "@/components/ui/tabs";
import { requireAdminPage } from "@/lib/auth/staff";
import { formatDate } from "@/lib/dates";
import {
  CATEGORY_FILTERS,
  orderFilterQuery,
  parseOrderFilters,
  PAYMENT_FILTERS,
  RANGE_FILTERS,
  type ParsedOrderFilters,
} from "@/lib/order-filters";
import {
  isOverdue,
  ITEM_CATEGORY_LABELS,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONE,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONE,
} from "@/lib/orders";
import { maskPhone } from "@/lib/phone";
import { listOrders } from "@/lib/services/orders";
import { listWorkFilterEmployees } from "@/lib/services/work";
import { workProgress } from "@/lib/work";
import type { WorkStatus } from "@prisma/client";

export const instant = false;

export const metadata: Metadata = { title: "Orders" };

const selectClass = "min-h-10 rounded-lg border border-input-line bg-white px-3 text-sm";

function assignedLabel(items: { assignee: { id: string; name: string } }[]) {
  const names = [...new Map(items.map((i) => [i.assignee.id, i.assignee.name])).values()];
  if (names.length === 0) return "—";
  return names.length === 1 ? names[0] : `${names[0]} +${names.length - 1}`;
}

function WorkBar({ items }: { items: { status: WorkStatus }[] }) {
  const { done, total, percent } = workProgress(items);
  return (
    <>
      <div className="h-1.5 overflow-hidden rounded-full bg-line-soft">
        <div className="h-full bg-success-strong" style={{ width: `${percent}%` }} />
      </div>
      <span className="text-xs text-muted">
        {total ? `${done} of ${total} done` : "Not allotted"}
      </span>
    </>
  );
}

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdminPage();
  const filters = parseOrderFilters(await searchParams);
  const [result, employees] = await Promise.all([listOrders(filters), listWorkFilterEmployees()]);
  const href = (overrides: Partial<ParsedOrderFilters>) => {
    const query = orderFilterQuery({ ...filters, page: undefined, ...overrides });
    return query ? `/admin/orders?${query}` : "/admin/orders";
  };
  const exportQuery = orderFilterQuery({ ...filters, page: undefined });
  const filtered = Boolean(
    filters.q || filters.category || filters.payment || filters.range || filters.assigned,
  );

  return (
    <>
      <PageHeader
        title="Orders"
        subtitle="Online orders and custom (Free) orders in one list"
        actions={
          <>
            <a
              href={`/api/admin/orders/export${exportQuery ? `?${exportQuery}` : ""}`}
              className={buttonClass({ variant: "line", size: "sm" })}
            >
              <Icon name="download" size="s" />
              Export Excel / CSV
            </a>
            <Link href="/admin/orders/new" className={buttonClass({ size: "sm" })}>
              + Create order
            </Link>
          </>
        }
      />

      <PageBody>
        <Tabs label="Order status">
          <TabLink href={href({ status: undefined })} active={!filters.status} count={result.all}>
            All
          </TabLink>
          {ORDER_STATUSES.map((s) => (
            <TabLink
              key={s}
              href={href({ status: s })}
              active={filters.status === s}
              count={result.byStatus[s] ?? 0}
            >
              {ORDER_STATUS_LABELS[s]}
            </TabLink>
          ))}
        </Tabs>

        <AutoSubmitForm
          id="order-filters"
          action="/admin/orders"
          label="Filter orders"
          className="flex flex-wrap items-center gap-2.5"
        >
          {filters.status && <input type="hidden" name="status" value={filters.status} />}
          <SearchField
            label="Search orders"
            placeholder="Order no., customer, phone, item"
            defaultValue={filters.q}
          />
          <select
            name="category"
            defaultValue={filters.category ?? ""}
            aria-label="Category"
            className={selectClass}
          >
            <option value="">All categories</option>
            {Object.entries(CATEGORY_FILTERS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            name="payment"
            defaultValue={filters.payment ?? ""}
            aria-label="Payment"
            className={selectClass}
          >
            <option value="">Any payment</option>
            {Object.entries(PAYMENT_FILTERS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            name="assigned"
            defaultValue={filters.assigned ?? ""}
            aria-label="Assigned to"
            className={selectClass}
          >
            <option value="">Anyone</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
            <option value="unassigned">Unassigned</option>
          </select>
          <select
            name="range"
            defaultValue={filters.range ?? ""}
            aria-label={filters.payment === "PAID" ? "Payment date range" : "Order creation date range"}
            className={selectClass}
          >
            <option value="">{filters.payment === "PAID" ? "Any payment date" : "Any time"}</option>
            {Object.entries(RANGE_FILTERS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {filters.range === "custom" && (
            <>
              <label className="flex items-center gap-1.5 text-sm">
                From
                <input
                  type="date"
                  name="from"
                  defaultValue={filters.from}
                  className={selectClass}
                />
              </label>
              <label className="flex items-center gap-1.5 text-sm">
                To
                <input type="date" name="to" defaultValue={filters.to} className={selectClass} />
              </label>
            </>
          )}
          <button
            type="submit"
            className="min-h-10 cursor-pointer rounded-lg border border-line-strong bg-white px-4 text-sm font-semibold"
          >
            Search
          </button>
          {filtered && (
            <Link
              href={href({
                q: "",
                category: undefined,
                payment: undefined,
                range: undefined,
                from: undefined,
                to: undefined,
                assigned: undefined,
              })}
              className="text-sm font-semibold text-gold-text"
            >
              Clear filters
            </Link>
          )}
        </AutoSubmitForm>

        {result.items.length === 0 ? (
          <EmptyState title={filtered || filters.status ? "No orders match" : "No orders yet"}>
            {filtered || filters.status ? (
              "Try a different search, filter or status."
            ) : (
              <>
                Free Orders from the website land here.{" "}
                <Link
                  href="/admin/orders/new"
                  className="text-gold-text underline underline-offset-2"
                >
                  Create an order
                </Link>{" "}
                for a phone or workshop order.
              </>
            )}
          </EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Customer</Th>
                <Th>Category</Th>
                <Th>Assigned</Th>
                <Th>Work</Th>
                <Th>Order status</Th>
                <Th>Payment</Th>
                <Th>Due</Th>
                <Th>Link</Th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((o) => {
                const late = isOverdue(o.promisedReadyDate, o.status);
                const linkOn = o.trackingLinks[0]?.isActive ?? false;
                return (
                  <tr key={o.id} className="hover:bg-highlight/60">
                    <Td>
                      <Link
                        href={`/admin/orders/${o.orderNo}`}
                        className="font-bold text-gold-text"
                      >
                        {o.orderNo}
                      </Link>
                      <div className="max-w-[260px] truncate text-xs text-muted">{o.title}</div>
                    </Td>
                    <Td>
                      {o.contactName}
                      <div className="text-xs text-muted">{maskPhone(o.contactPhone)}</div>
                    </Td>
                    <Td>{o.items[0] ? ITEM_CATEGORY_LABELS[o.items[0].category] : "—"}</Td>
                    <Td className="whitespace-nowrap">{assignedLabel(o.workItems)}</Td>
                    <Td className="min-w-[120px]">
                      <WorkBar items={o.workItems} />
                    </Td>
                    <Td>
                      <Chip tone={ORDER_STATUS_TONE[o.status]}>
                        {ORDER_STATUS_LABELS[o.status]}
                      </Chip>
                    </Td>
                    <Td>
                      <Chip tone={PAYMENT_STATUS_TONE[o.paymentStatus]}>
                        {PAYMENT_STATUS_LABELS[o.paymentStatus]}
                      </Chip>
                    </Td>
                    <Td className={`font-semibold whitespace-nowrap ${late ? "text-danger" : ""}`}>
                      {o.promisedReadyDate ? formatDate(o.promisedReadyDate) : "—"}
                      {late && <span className="sr-only"> (overdue)</span>}
                    </Td>
                    <Td>
                      <Chip tone={linkOn ? "ok" : "mute"}>{linkOn ? "On" : "Off"}</Chip>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-muted">
          <span>
            Showing {result.items.length} of {result.total} order{result.total === 1 ? "" : "s"}
          </span>
          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            href={(p) => href({ page: p })}
          />
        </div>
      </PageBody>
    </>
  );
}
