import type { Metadata } from "next";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { TagForm } from "@/components/admin/taxonomy-forms";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { requireAdminPage } from "@/lib/auth/staff";
import { listAdminTags } from "@/lib/services/admin-catalog";
import { deleteTagAction } from "../categories/actions";

export const instant = false;

export const metadata: Metadata = { title: "Tags" };

export default async function TagsPage() {
  await requireAdminPage();
  const tags = await listAdminTags();
  return (
    <>
      <PageHeader
        back={{ href: "/admin/products", label: "Products" }}
        title="Tags"
        subtitle="Labels like Premium, New or Bestseller. “premium” fills the home Premium Collection and the Masterpieces page."
      />
      <PageBody>
        <Card className="flex flex-col gap-3 p-5">
          <h2 className="text-lg">Add a tag</h2>
          <TagForm tag={null} />
        </Card>
        <ul className="flex flex-col gap-4">
          {tags.map((t) => (
            <li key={t.id}>
              <Card className="flex flex-col gap-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 text-lg">
                    <Chip tone={t.tone}>{t.name}</Chip>
                    <span className="font-sans text-sm font-normal text-muted">
                      /products?tag={t.slug} · {t.productCount}{" "}
                      {t.productCount === 1 ? "product" : "products"}
                      {t.isActive ? "" : " · inactive"}
                    </span>
                  </h2>
                  <form action={deleteTagAction.bind(null, t.id)}>
                    <ConfirmSubmit
                      message={`Delete the “${t.name}” tag? It will be removed from ${t.productCount} ${t.productCount === 1 ? "product" : "products"}. This can't be undone.`}
                      className="min-h-9 cursor-pointer rounded-lg px-3 text-sm font-semibold text-danger"
                    >
                      Delete<span className="sr-only"> {t.name}</span>
                    </ConfirmSubmit>
                  </form>
                </div>
                <details>
                  <summary className="cursor-pointer text-sm font-semibold text-gold-text">
                    Edit
                  </summary>
                  <div className="pt-3">
                    <TagForm
                      tag={{
                        id: t.id,
                        name: t.name,
                        slug: t.slug,
                        tone: t.tone,
                        showOnCard: t.showOnCard,
                        isActive: t.isActive,
                      }}
                    />
                  </div>
                </details>
              </Card>
            </li>
          ))}
        </ul>
      </PageBody>
    </>
  );
}
