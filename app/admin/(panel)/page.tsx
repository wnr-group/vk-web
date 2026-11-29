import type { Metadata } from "next";
import Link from "next/link";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { Table, Td, Th } from "@/components/ui/table";
import { requireAdminPage } from "@/lib/auth/staff";
import { formatLongDate, formatRelative, greeting } from "@/lib/dates";
import { formatRupeesCompact } from "@/lib/format";
import {
  ITEM_CATEGORY_LABELS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONE,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONE,
} from "@/lib/orders";
import { paymentMethodLabel } from "@/lib/payments/labels";
import { getDashboard } from "@/lib/services/dashboard";
import { ENQUIRY_TYPES } from "@/lib/validation/enquiry";
import { TEAM_LABELS } from "@/lib/validation/staff";
import { dueInfo, initials } from "@/lib/work";

export const instant = false;

export const metadata: Metadata = { title: "Dashboard" };

type Todo = {
  key: string;
  type: string;
  tone: ChipTone;
  title: string;
  detail: string;
  href: string;
  cta: string;
};

function ago(d: Date, now: Date) {
  const minutes = Math.max(1, Math.round((now.getTime() - d.getTime()) / 60_000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"}`;
}

export default async function DashboardPage() {
  const staff = await requireAdminPage();
  const now = new Date();
  const d = await getDashboard(now);
  const a = d.attention;

  const kpis: { label: string; value: string; chip: string; tone: ChipTone; href: string }[] = [
    {
      label: "New orders to confirm",
      value: String(d.kpis.received),
      chip: "Received",
      tone: "mute",
      href: "/admin/orders?status=RECEIVED",
    },
    {
      label: "In production",
      value: String(d.kpis.inProduction),
      chip: d.kpis.overdueWork ? `${d.kpis.overdueWork} overdue` : "On track",
      tone: d.kpis.overdueWork ? "bad" : "ok",
      href: d.kpis.overdueWork ? "/admin/works" : "/admin/orders?status=IN_PRODUCTION",
    },
    {
      label: "Ready to ship",
      value: String(d.kpis.readyToShip),
      chip: "Ready to Ship",
      tone: "purple",
      href: "/admin/orders?status=READY_TO_SHIP",
    },
    {
      label: "Open wholesale quotes",
      value: String(d.kpis.newQuotes),
      chip: "New",
      tone: "info",
      href: "/admin/quotes?status=NEW",
    },
    {
      label: "Buyers awaiting approval",
      value: String(d.kpis.pendingBuyers),
      chip: "Pending",
      tone: "warn",
      href: "/admin/buyers",
    },
    {
      label: "Paid online this month",
      value: formatRupeesCompact(d.kpis.paidMonthAmount),
      chip: `${d.kpis.paidMonthCount} order${d.kpis.paidMonthCount === 1 ? "" : "s"}`,
      tone: "ok",
      href: "/admin/orders?payment=PAID&range=month",
    },
  ];

  const todos: Todo[] = [
    ...a.newOrders.items.map((o) => ({
      key: `n-${o.orderNo}`,
      type: "New order",
      tone: "info" as const,
      title: `${o.orderNo} · ${o.title}`,
      detail: `Received ${ago(o.createdAt, now)} ago · confirm${o.kind === "FREE_ORDER" ? " & quote" : ""}`,
      href: `/admin/orders/${o.orderNo}`,
      cta: "Review",
    })),
    ...a.paidOrders.items.map((o) => ({
      key: `p-${o.orderNo}`,
      type: "Paid online",
      tone: "ok" as const,
      title: `${o.orderNo} · ${o.title}`,
      detail: `Paid via ${paymentMethodLabel(o.payments[0]?.method)} · allocate the work`,
      href: `/admin/orders/${o.orderNo}#work`,
      cta: "Allocate",
    })),
    ...a.quotes.items.map((q) => ({
      key: `q-${q.quoteNo}`,
      type: "Quote request",
      tone: "gold" as const,
      title: `${q.quoteNo} · ${q.buyer.businessName}`,
      detail: `${q._count.items} product${q._count.items === 1 ? "" : "s"} · waiting ${q.sentAt ? ago(q.sentAt, now) : ""}`,
      href: `/admin/quotes/${q.quoteNo}`,
      cta: "Answer",
    })),
    ...a.buyers.items.map((b) => ({
      key: `b-${b.businessName}`,
      type: "Buyer approval",
      tone: "warn" as const,
      title: `${b.businessName}, ${b.cityState.split(",")[0]}`,
      detail: `Applied ${formatRelative(b.createdAt).replace(/, .*$/, "").toLowerCase()} · ${b.gstin ? "GSTIN given" : "no GSTIN"}`,
      href: "/admin/buyers",
      cta: "Approve",
    })),
    ...a.enquiries.items.map((e) => ({
      key: `e-${e.refNo}`,
      type: "Enquiry",
      tone: "info" as const,
      title: `${e.refNo} · ${e.name}`,
      detail: `${ENQUIRY_TYPES[e.type]}${e.productName ? ` · ${e.productName}` : ""} · ${ago(e.createdAt, now)} ago`,
      href: `/admin/enquiries/${e.refNo}`,
      cta: "Reply",
    })),
    ...a.completed.items.map((w) => ({
      key: `c-${w.order.orderNo}-${w.title}`,
      type: "Work completed",
      tone: "ok" as const,
      title: `${w.title} — ${w.order.orderNo}`,
      detail: `${w.assignee.name} · set the next order status`,
      href: `/admin/orders/${w.order.orderNo}`,
      cta: "Update",
    })),
    ...a.overdue.items.map((w) => ({
      key: `o-${w.order.orderNo}-${w.title}`,
      type: "Overdue work",
      tone: "bad" as const,
      title: `${w.title} — ${w.order.orderNo}`,
      detail: `${dueInfo({ dueDate: w.dueDate, status: "IN_PROGRESS", completedAt: null }, now).text} · ${w.assignee.name}`,
      href: "/admin/works",
      cta: "Check",
    })),
  ];
  const todoTotal = Object.values(a).reduce((n, g) => n + g.total, 0);
  const more = [
    { total: a.newOrders.total, href: "/admin/orders?status=RECEIVED", label: "new orders" },
    { total: a.quotes.total, href: "/admin/quotes?status=NEW", label: "quote requests" },
    {
      total: a.enquiries.total,
      href: "/admin/quotes?tab=enquiries&status=NEW",
      label: "enquiries",
    },
    { total: a.overdue.total, href: "/admin/works", label: "overdue jobs" },
  ].filter((m) => m.total > 3);

  return (
    <>
      <PageHeader
        title={`${greeting(now)}, ${staff.name.split(" ")[0]}`}
        subtitle={formatLongDate(now)}
        actions={
          <div className="flex flex-wrap gap-2.5">
            <Link href="/admin/orders/new" className={buttonClass({ variant: "gold", size: "sm" })}>
              + Create order
            </Link>
            <Link
              href="/admin/products/new"
              className={buttonClass({ variant: "line", size: "sm" })}
            >
              + Add product
            </Link>
            <a
              href="/api/admin/orders/export"
              className={buttonClass({ variant: "line", size: "sm" })}
            >
              <Icon name="download" size="s" />
              Export CSV
            </a>
          </div>
        }
      />
      <PageBody>
        <section
          aria-label="Today at a glance"
          className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5"
        >
          {kpis.map((k) => (
            <Link
              key={k.label}
              href={k.href}
              className="flex flex-col gap-1.5 rounded-xl border border-line bg-card p-[18px] text-espresso no-underline hover:border-wood"
            >
              <span className="text-sm font-semibold text-muted">{k.label}</span>
              <span className="font-serif text-[36px] leading-none font-bold">{k.value}</span>
              <Chip tone={k.tone} className="self-start">
                {k.chip}
              </Chip>
            </Link>
          ))}
        </section>

        <div className="flex flex-wrap items-start gap-6">
          <Card className="min-w-0 flex-[999_1_520px] overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="text-[19px]">Needs your attention</h2>
              <Chip tone={todoTotal ? "bad" : "ok"}>
                {todoTotal} item{todoTotal === 1 ? "" : "s"}
              </Chip>
            </div>
            {todos.length === 0 ? (
              <p className="px-5 py-6 text-muted">All caught up — nothing is waiting for you.</p>
            ) : (
              todos.map((t) => (
                <div
                  key={t.key}
                  className="flex flex-wrap items-center gap-3.5 border-b border-[#EFE5D6] px-5 py-3.5 last:border-b-0"
                >
                  <Chip tone={t.tone} className="min-w-[120px] justify-center">
                    {t.type}
                  </Chip>
                  <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
                    <span className="truncate text-sm font-semibold">{t.title}</span>
                    <span className="text-xs text-muted">{t.detail}</span>
                  </div>
                  <Link href={t.href} className={buttonClass({ variant: "line", size: "sm" })}>
                    {t.cta}
                  </Link>
                </div>
              ))
            )}
            {more.length > 0 && (
              <p className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-5 py-3 text-sm">
                {more.map((m) => (
                  <Link key={m.href} href={m.href}>
                    All {m.total} {m.label} →
                  </Link>
                ))}
              </p>
            )}
          </Card>

          <Card className="flex-[1_1_320px] overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="text-[19px]">Team workload</h2>
              <Link href="/admin/works" className="text-sm">
                Works board
              </Link>
            </div>
            {d.team.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">
                No employees yet. <Link href="/admin/employees">Add your team</Link>.
              </p>
            ) : (
              d.team.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center gap-3 border-b border-[#EFE5D6] px-5 py-3 last:border-b-0"
                >
                  <span className="flex size-[34px] flex-none items-center justify-center rounded-full bg-[#F4E3BF] text-xs font-bold text-[#6A480C]">
                    {initials(m.name)}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-semibold">{m.name}</span>
                    <span className="text-xs text-muted">
                      {m.team ? TEAM_LABELS[m.team] : "Employee"}
                    </span>
                  </div>
                  <span className="text-right text-sm">
                    <strong>{m.open}</strong> open
                    <br />
                    <span
                      className={`text-xs ${m.overdue || m.dueToday ? "text-danger" : "text-success"}`}
                    >
                      {m.overdue
                        ? `${m.overdue} overdue`
                        : m.dueToday
                          ? `${m.dueToday} due today`
                          : "On track"}
                    </span>
                  </span>
                </div>
              ))
            )}
          </Card>
        </div>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-[19px]">Recent orders</h2>
            <Link href="/admin/orders" className="text-sm">
              All orders →
            </Link>
          </div>
          {d.recent.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <thead>
                  <tr>
                    <Th>Order</Th>
                    <Th>Customer</Th>
                    <Th>Type</Th>
                    <Th>Order status</Th>
                    <Th>Payment</Th>
                    <Th>Updated</Th>
                  </tr>
                </thead>
                <tbody>
                  {d.recent.map((o) => (
                    <tr key={o.orderNo}>
                      <Td>
                        <Link href={`/admin/orders/${o.orderNo}`} className="font-semibold">
                          {o.orderNo}
                        </Link>
                      </Td>
                      <Td>{o.contactName}</Td>
                      <Td>{ITEM_CATEGORY_LABELS[o.items[0]?.category ?? "FREE"]}</Td>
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
                      <Td className="text-muted">{formatRelative(o.updatedAt)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Card>
      </PageBody>
    </>
  );
}
