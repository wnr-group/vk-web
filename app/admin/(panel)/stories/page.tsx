import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageBody, PageHeader } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Table, Td, Th } from "@/components/ui/table";
import { requireAdminPage } from "@/lib/auth/staff";
import { formatDate } from "@/lib/dates";
import { listAdminStories } from "@/lib/services/stories";

export const instant = false;

export const metadata: Metadata = { title: "Stories" };

export default async function StoriesAdminPage() {
  await requireAdminPage();
  const stories = await listAdminStories();
  const published = stories.filter((s) => s.isPublished).length;
  return (
    <>
      <PageHeader
        title="Stories"
        subtitle={`“From the Workshop” on the home page and /stories · ${published} published of ${stories.length}`}
        actions={
          <Link href="/admin/stories/new" className={buttonClass({ size: "sm" })}>
            + New story
          </Link>
        }
      />
      <PageBody>
        {stories.length === 0 ? (
          <EmptyState title="No stories yet">
            Write about how a piece is carved, wood choices, or a finished project. The latest three
            published stories show on the home page.
          </EmptyState>
        ) : (
          <Card className="overflow-x-auto">
            <Table>
              <thead>
                <tr>
                  <Th>Story</Th>
                  <Th>Label</Th>
                  <Th>Status</Th>
                  <Th>Updated</Th>
                  <Th>
                    <span className="sr-only">Actions</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {stories.map((s) => (
                  <tr key={s.id}>
                    <Td className="font-semibold">
                      {s.title}
                      <div className="text-xs font-normal text-muted">/stories/{s.slug}</div>
                    </Td>
                    <Td>{s.category}</Td>
                    <Td>
                      <Chip tone={s.isPublished ? "ok" : "mute"}>
                        {s.isPublished ? "Published" : "Draft"}
                      </Chip>
                    </Td>
                    <Td className="text-muted">
                      {formatDate(s.updatedAt)}
                      {s.updatedBy ? ` · ${s.updatedBy.name}` : ""}
                    </Td>
                    <Td className="text-right">
                      <Link href={`/admin/stories/${s.id}`} className="font-semibold">
                        Edit
                      </Link>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        )}
      </PageBody>
    </>
  );
}
