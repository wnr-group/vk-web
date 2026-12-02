import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageBody, PageHeader } from "@/components/admin/ui";
import { AutoSubmitForm } from "@/components/site/auto-submit";
import { buttonClass } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { Table, Td, Th } from "@/components/ui/table";
import { requireAdminPage } from "@/lib/auth/staff";
import { listWorkFilterEmployees, listAllWork } from "@/lib/services/work";
import {
  dueInfo,
  initials,
  WORK_PRIORITY_LABELS,
  WORK_STATUSES,
  WORK_STATUS_LABELS,
  WORK_STATUS_TONE,
} from "@/lib/work";

export const instant = false;

export const metadata: Metadata = { title: "Works & allocation" };

export default async function WorksPage({ searchParams }: PageProps<"/admin/works">) {
  await requireAdminPage();
  const sp = await searchParams;
  const view = sp.view === "table" ? "table" : "board";
  const employees = await listWorkFilterEmployees();
  const employee =
    typeof sp.employee === "string" && /^[a-z0-9]{10,40}$/.test(sp.employee)
      ? sp.employee
      : undefined;
  const { items, byStatus } = await listAllWork({ employee });

  const href = (overrides: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const merged = { view: view === "table" ? "table" : undefined, employee, ...overrides };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const s = params.toString();
    return s ? `/admin/works?${s}` : "/admin/works";
  };
  const exportHref = `/api/admin/works/export${employee ? `?employee=${employee}` : ""}`;
  const viewButton = (v: "board" | "table", label: string) => (
    <Link
      href={href({ view: v === "table" ? "table" : undefined })}
      aria-current={view === v ? "true" : undefined}
      className={`flex min-h-9 items-center px-3.5 text-sm font-semibold no-underline ${view === v ? "bg-espresso text-cream" : "bg-white text-espresso"}`}
    >
      {label}
    </Link>
  );

  return (
    <>
      <PageHeader
        title="Works & allocation"
        subtitle="Every job across all orders, with its current work status"
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="View"
              className="flex overflow-hidden rounded-lg border border-pill-line"
            >
              {viewButton("board", "Board")}
              {viewButton("table", "Table")}
            </div>
            <AutoSubmitForm
              id="works-filter"
              action="/admin/works"
              label="Filter works"
              className="flex gap-2"
            >
              {view === "table" && <input type="hidden" name="view" value="table" />}
              <select
                name="employee"
                defaultValue={employee ?? ""}
                aria-label="Employee"
                className="min-h-9 rounded-lg border border-input-line bg-white px-3 text-sm"
              >
                <option value="">All employees</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
              <noscript>
                <button type="submit">Filter</button>
              </noscript>
            </AutoSubmitForm>
            <a href={exportHref} className={buttonClass({ variant: "line", size: "sm" })}>
              <Icon name="download" size="s" />
              Export CSV
            </a>
          </div>
        }
      />
      <PageBody>
        {items.length === 0 ? (
          <EmptyState title={employee ? "No jobs for this employee" : "No jobs yet"}>
            Open an order and use <strong>Work allocation</strong> to give jobs to your team.
          </EmptyState>
        ) : view === "board" ? (
          <div className="grid items-start gap-[18px] md:grid-cols-3">
            {WORK_STATUSES.map((status) => {
              const column = items.filter((w) => w.status === status);
              return (
                <section
                  key={status}
                  aria-label={WORK_STATUS_LABELS[status]}
                  className="flex flex-col gap-2.5 rounded-xl bg-[#EFE7DA] p-3"
                >
                  <div className="flex items-center justify-between px-1.5 py-1">
                    <Chip tone={WORK_STATUS_TONE[status]} className="text-[13px]">
                      {WORK_STATUS_LABELS[status]}
                    </Chip>
                    <span className="text-[13px] font-semibold text-muted">
                      {byStatus[status] ?? 0}
                    </span>
                  </div>
                  {column.map((w) => {
                    const due = dueInfo(w);
                    return (
                      <Link
                        key={w.id}
                        href={`/admin/orders/${w.order.orderNo}#work`}
                        className="flex flex-col gap-2 rounded-xl border border-line bg-card p-3.5 text-espresso no-underline hover:border-wood"
                      >
                        <span className="flex justify-between gap-2">
                          <span className="text-sm font-semibold">{w.title}</span>
                          {w.priority === "HIGH" && (
                            <Chip tone="bad" className="text-[11px]">
                              High
                            </Chip>
                          )}
                        </span>
                        <span className="text-xs text-muted">{w.order.orderNo}</span>
                        <span className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5">
                            <span className="flex size-6 items-center justify-center rounded-full bg-[#F4E3BF] text-[10px] font-bold text-[#6A480C]">
                              {initials(w.assignee.name)}
                            </span>
                            {w.assignee.name}
                          </span>
                          <span className={`font-semibold ${due.late ? "text-danger" : ""}`}>
                            {w.dueDate || w.status === "COMPLETED" ? due.text : ""}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </section>
              );
            })}
          </div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Job</Th>
                <Th>Order</Th>
                <Th>Employee</Th>
                <Th>Priority</Th>
                <Th>Due</Th>
                <Th>Work status</Th>
              </tr>
            </thead>
            <tbody>
              {items.map((w) => {
                const due = dueInfo(w);
                return (
                  <tr key={w.id}>
                    <Td className="font-semibold">{w.title}</Td>
                    <Td>
                      <Link
                        href={`/admin/orders/${w.order.orderNo}#work`}
                        className="text-gold-text"
                      >
                        {w.order.orderNo}
                      </Link>
                    </Td>
                    <Td>{w.assignee.name}</Td>
                    <Td>{WORK_PRIORITY_LABELS[w.priority]}</Td>
                    <Td
                      className={`font-semibold whitespace-nowrap ${due.late ? "text-danger" : ""}`}
                    >
                      {w.dueDate || w.status === "COMPLETED" ? due.text : "—"}
                    </Td>
                    <Td>
                      <Chip tone={WORK_STATUS_TONE[w.status]}>{WORK_STATUS_LABELS[w.status]}</Chip>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </PageBody>
    </>
  );
}
