import type { Metadata } from "next";
import { CopyForm } from "@/components/admin/copy-form";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { Card } from "@/components/ui/card";
import { requireAdminPage } from "@/lib/auth/staff";
import { COPY_GROUPS, mergeCopy } from "@/lib/copy";
import { readSetting } from "@/lib/services/admin-content";

export const instant = false;

export const metadata: Metadata = { title: "Page text" };

export default async function PageTextPage() {
  await requireAdminPage();
  const values = mergeCopy(await readSetting("site.copy"));
  return (
    <>
      <PageHeader
        title="Page text"
        subtitle="Headings and short texts on the home, about, custom-made and collection pages. Leave a box empty to go back to the original text."
      />
      <PageBody>
        {COPY_GROUPS.map((group) => (
          <Card key={group.id} id={group.id} className="flex flex-col gap-3 p-5">
            <h2 className="text-lg">{group.title}</h2>
            <CopyForm group={group} values={values} />
          </Card>
        ))}
      </PageBody>
    </>
  );
}
