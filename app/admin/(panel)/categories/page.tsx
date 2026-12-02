import type { Metadata } from "next";
import { CategoryForm } from "@/components/admin/taxonomy-forms";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { requireAdminPage } from "@/lib/auth/staff";
import { parseFilterGroups } from "@/lib/catalog";
import { listAdminCategories } from "@/lib/services/admin-catalog";
import { moveCategoryAction } from "./actions";

export const instant = false;

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireAdminPage();
  const categories = await listAdminCategories();
  return (
    <>
      <PageHeader
        back={{ href: "/admin/products", label: "Products" }}
        title="Categories"
        subtitle="Order here is the order of the category pills on the website"
      />
      <PageBody>
        <Card className="flex flex-col gap-3 p-5">
          <h2 className="text-lg">Add a category</h2>
          <CategoryForm category={null} />
        </Card>
        <ol className="flex flex-col gap-4">
          {categories.map((c, i) => (
            <li key={c.id}>
              <Card className="flex flex-col gap-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 text-lg">
                    {c.name}
                    <Chip tone={c.isActive ? "ok" : "mute"}>
                      {c.isActive ? "Active" : "Hidden"}
                    </Chip>
                    <span className="font-sans text-sm font-normal text-muted">
                      {c.productCount} {c.productCount === 1 ? "product" : "products"}
                    </span>
                  </h2>
                  <div className="flex gap-1">
                    <form action={moveCategoryAction.bind(null, c.id, -1)}>
                      <button
                        type="submit"
                        disabled={i === 0}
                        aria-label={`Move ${c.name} up`}
                        className="min-h-9 cursor-pointer rounded-lg border border-line bg-white px-3 disabled:opacity-40"
                      >
                        ↑
                      </button>
                    </form>
                    <form action={moveCategoryAction.bind(null, c.id, 1)}>
                      <button
                        type="submit"
                        disabled={i === categories.length - 1}
                        aria-label={`Move ${c.name} down`}
                        className="min-h-9 cursor-pointer rounded-lg border border-line bg-white px-3 disabled:opacity-40"
                      >
                        ↓
                      </button>
                    </form>
                  </div>
                </div>
                <details>
                  <summary className="cursor-pointer text-sm font-semibold text-gold-text">
                    Edit
                  </summary>
                  <div className="pt-3">
                    <CategoryForm
                      category={{
                        id: c.id,
                        name: c.name,
                        slug: c.slug,
                        isActive: c.isActive,
                        filterGroups: parseFilterGroups(c.filterGroups),
                      }}
                    />
                  </div>
                </details>
              </Card>
            </li>
          ))}
        </ol>
      </PageBody>
    </>
  );
}
