import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { requireAdminPage } from "@/lib/auth/staff";
import { toFormValues } from "@/lib/product-form";
import { getAdminProduct, listCategoryOptions, listTagOptions } from "@/lib/services/admin-catalog";
import { archiveProductAction } from "../actions";

export const instant = false;

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({
  params,
  searchParams,
}: PageProps<"/admin/products/[id]">) {
  await requireAdminPage();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [product, categories, tags] = await Promise.all([
    getAdminProduct(id),
    listCategoryOptions(),
    listTagOptions(),
  ]);
  if (!product) notFound();
  const archived = !!product.archivedAt;

  return (
    <>
      <PageHeader
        back={{ href: "/admin/products", label: "Products" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {product.name} {archived && <Chip tone="bad">Archived</Chip>}
          </span>
        }
        subtitle={sp.created ? "Product created — keep adding details, then save." : undefined}
        actions={
          <form action={archiveProductAction.bind(null, product.id, !archived)}>
            <Button type="submit" variant={archived ? "line" : "danger"} size="sm">
              {archived ? "Restore product" : "Archive product"}
            </Button>
          </form>
        }
      />
      <PageBody>
        <ProductForm
          values={toFormValues(product)}
          categories={categories}
          tags={tags}
          publicUrl={
            !archived && product.status === "PUBLISHED" ? `/products/${product.slug}` : null
          }
        />
      </PageBody>
    </>
  );
}
