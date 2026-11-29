import type { Metadata } from "next";
import Link from "next/link";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Table, Td, Th } from "@/components/ui/table";
import { requireAdminPage } from "@/lib/auth/staff";
import { formatDateTime } from "@/lib/dates";
import { listLegalPages } from "@/lib/services/pages";

export const instant = false;

export const metadata: Metadata = { title: "Legal pages" };

export default async function PagesPage() {
  await requireAdminPage();
  const pages = await listLegalPages();
  return (
    <>
      <PageHeader
        title="Legal pages"
        subtitle="Privacy, terms, shipping and returns — linked from checkout and the footer"
      />
      <PageBody>
        <Card className="overflow-hidden">
          <Table>
            <thead>
              <tr>
                <Th>Page</Th>
                <Th>Address</Th>
                <Th>Last updated</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {pages.map((p) => (
                <tr key={p.slug}>
                  <Td className="font-semibold">
                    {p.title}{" "}
                    {!p.body && (
                      <Chip tone="warn" className="ml-1">
                        Empty
                      </Chip>
                    )}
                  </Td>
                  <Td>
                    <Link href={`/${p.slug}`} target="_blank">
                      /{p.slug}
                    </Link>
                  </Td>
                  <Td className="text-muted">
                    {p.updatedAt
                      ? `${formatDateTime(p.updatedAt)}${p.updatedBy ? ` · ${p.updatedBy}` : ""}`
                      : "—"}
                  </Td>
                  <Td className="text-right">
                    <Link href={`/admin/pages/${p.slug}`} className="font-semibold">
                      Edit
                    </Link>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </PageBody>
    </>
  );
}
