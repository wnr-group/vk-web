import { parsePageNumber } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { ResendButton } from "@/components/admin/resend-button";
import { SearchField } from "@/components/admin/search-field";
import { EmptyState, PageBody, PageHeader, Pagination } from "@/components/admin/ui";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { PillLink } from "@/components/ui/pill";
import { Table, Td, Th } from "@/components/ui/table";
import { requireAdminPage } from "@/lib/auth/staff";
import { formatDateTime } from "@/lib/dates";
import { listNotifications } from "@/lib/services/mailer";

export const instant = false;

export const metadata: Metadata = { title: "Email log" };

const STATUSES = ["SENT", "FAILED", "SKIPPED"] as const;
const LABELS = { SENT: "Sent", FAILED: "Failed", SKIPPED: "Not sent" } as const;
const TONES: Record<(typeof STATUSES)[number], ChipTone> = {
  SENT: "ok",
  FAILED: "bad",
  SKIPPED: "warn",
};

function relatedHref(type: string | null, id: string | null) {
  if (!type || !id) return null;
  if (type === "buyer") return "/admin/buyers";
  return null;
}

export default async function NotificationsPage({
  searchParams,
}: PageProps<"/admin/notifications">) {
  await requireAdminPage();
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status);
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const page = parsePageNumber(sp.page);
  const result = await listNotifications({ status, q: q || undefined, page });
  const all = STATUSES.reduce((n, s) => n + (result.byStatus[s] ?? 0), 0);
  const href = (overrides: { status?: string; page?: number }) => {
    const params = new URLSearchParams();
    const next = { status, q: q || undefined, ...overrides };
    for (const [k, v] of Object.entries(next)) if (v) params.set(k, String(v));
    const s = params.toString();
    return s ? `/admin/notifications?${s}` : "/admin/notifications";
  };

  return (
    <>
      <PageHeader
        title="Email log"
        subtitle="Every email the website sent — to customers, buyers, staff and VK. Re-send any that failed."
      />
      <PageBody>
        <div className="flex flex-wrap items-center gap-3">
          <form action="/admin/notifications" role="search" className="flex flex-[1_1_260px]">
            {status && <input type="hidden" name="status" value={status} />}
            <SearchField
              label="Search emails"
              placeholder="Search address, subject, template"
              defaultValue={q}
            />
          </form>
          <nav aria-label="Email status" className="flex flex-wrap gap-2">
            <PillLink href={href({ status: undefined })} active={!status}>
              All {all}
            </PillLink>
            {STATUSES.map((s) => (
              <PillLink key={s} href={href({ status: s })} active={status === s}>
                {LABELS[s]} {result.byStatus[s] ?? 0}
              </PillLink>
            ))}
          </nav>
        </div>
        {result.items.length === 0 ? (
          <EmptyState title={q || status ? "No emails match" : "No emails yet"}>
            Emails appear here as soon as the website sends them.
          </EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>When</Th>
                <Th>To</Th>
                <Th>Subject</Th>
                <Th>Status</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((n) => {
                const related = relatedHref(n.relatedType, n.relatedId);
                return (
                  <tr key={n.id}>
                    <Td className="whitespace-nowrap text-muted">{formatDateTime(n.createdAt)}</Td>
                    <Td className="break-all">{n.to}</Td>
                    <Td>
                      {n.subject ?? n.template}
                      <div className="text-xs text-muted">
                        {n.template}
                        {related && (
                          <>
                            {" · "}
                            <Link href={related}>open</Link>
                          </>
                        )}
                      </div>
                      {n.error && <div className="text-xs text-danger">{n.error}</div>}
                    </Td>
                    <Td>
                      <Chip tone={TONES[n.status]}>{LABELS[n.status]}</Chip>
                      {n.resentAt && (
                        <div className="text-xs text-muted">
                          Re-sent {formatDateTime(n.resentAt)}
                        </div>
                      )}
                    </Td>
                    <Td>{n.status !== "SENT" && n.canResend && <ResendButton id={n.id} />}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
        <Pagination page={page} pageCount={result.pageCount} href={(p) => href({ page: p })} />
      </PageBody>
    </>
  );
}
