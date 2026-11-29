import type { Metadata } from "next";
import { ProductForm } from "@/components/admin/product-form";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/staff";
import { EMPTY_PRODUCT } from "@/lib/product-form";
import { listCategoryOptions, listTagOptions } from "@/lib/services/admin-catalog";

export const instant = false;

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  await requireAdminPage();
  const [categories, tags] = await Promise.all([listCategoryOptions(), listTagOptions()]);
  return (
    <>
      <PageHeader back={{ href: "/admin/products", label: "Products" }} title="Add product" />
      <PageBody>
        <ProductForm values={EMPTY_PRODUCT} categories={categories} tags={tags} publicUrl={null} />
      </PageBody>
    </>
  );
}
