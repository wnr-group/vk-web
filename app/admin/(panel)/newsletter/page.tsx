import { parsePageNumber } from "@/lib/pagination";
import type { Metadata } from "next";
import { EmptyState, PageBody, PageHeader, Pagination } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { Table, Td, Th } from "@/components/ui/table";
import { requireAdminPage } from "@/lib/auth/staff";
import { formatDateTime } from "@/lib/dates";
import { listSubscribers } from "@/lib/services/newsletter";

export const instant = false;

export const metadata: Metadata = { title: "Newsletter" };

export default async function NewsletterPage({ searchParams }: PageProps<"/admin/newsletter">) {
  await requireAdminPage();
  const page = parsePageNumber((await searchParams).page);
  const { items, total, pageCount } = await listSubscribers(page);
  return (
    <>
      <PageHeader
        title="Newsletter"
        subtitle={`${total} ${total === 1 ? "person has" : "people have"} joined the Lakshmi family from the website`}
        actions={
          <a
            href="/api/admin/newsletter/export"
            className={buttonClass({ variant: "line", size: "sm" })}
          >
            Export CSV
          </a>
        }
      />
      <PageBody>
        {items.length === 0 ? (
          <EmptyState title="No sign-ups yet">
            Emails entered in the footer &quot;Join the Lakshmi family&quot; form appear here.
          </EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Email</Th>
                <Th>Where</Th>
                <Th>Joined</Th>
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id}>
                  <Td className="font-medium break-all">{s.email}</Td>
                  <Td className="text-muted">{s.source ?? "—"}</Td>
                  <Td className="text-muted">{formatDateTime(s.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={page} pageCount={pageCount} href={(p) => `/admin/newsletter?page=${p}`} />
      </PageBody>
    </>
  );
}
