import { parsePageNumber } from "@/lib/pagination";
import type { Metadata } from "next";
import { SearchField } from "@/components/admin/search-field";
import Image from "next/image";
import Link from "next/link";
import { EmptyState, PageBody, PageHeader, Pagination } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { PhotoPlaceholder } from "@/components/ui/primitives";
import { Table, Td, Th } from "@/components/ui/table";
import { requireAdminPage } from "@/lib/auth/staff";
import {
  ADMIN_PRODUCT_TABS,
  listAdminProducts,
  listCategoryOptions,
  type AdminProductTab,
} from "@/lib/services/admin-catalog";

export const instant = false;

export const metadata: Metadata = { title: "Products & categories" };

const CHANNELS = [
  { key: "catalogue", label: "Catalogue", tone: "mute" },
  { key: "wholesale", label: "Wholesale", tone: "info" },
  { key: "furnished", label: "Furnished", tone: "ok" },
  { key: "semi", label: "Semi-Furnished", tone: "gold" },
] as const;

export default async function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireAdminPage();
  const sp = await searchParams;
  const tab =
    (Object.keys(ADMIN_PRODUCT_TABS) as AdminProductTab[]).find((t) => t === sp.tab) ?? "all";
  const q = typeof sp.q === "string" ? sp.q : "";
  const category = typeof sp.category === "string" ? sp.category : "";
  const visibility =
    sp.visibility === "PUBLISHED" || sp.visibility === "HIDDEN" ? sp.visibility : undefined;
  const page = parsePageNumber(sp.page);
  const [result, categories] = await Promise.all([
    listAdminProducts({ tab, q, category: category || undefined, visibility, page }),
    listCategoryOptions(),
  ]);

  const href = (overrides: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    const merged: Record<string, string | number | undefined> = {
      tab: tab === "all" ? undefined : tab,
      q: q || undefined,
      category: category || undefined,
      visibility,
      ...overrides,
    };
    for (const [k, v] of Object.entries(merged))
      if (v !== undefined && v !== "") params.set(k, String(v));
    const s = params.toString();
    return s ? `/admin/products?${s}` : "/admin/products";
  };

  return (
    <>
      <PageHeader
        title="Products & categories"
        subtitle="One catalogue — choose where each product appears"
        actions={
          <>
            <Link href="/admin/categories" className={buttonClass({ variant: "line", size: "sm" })}>
              Categories
            </Link>
            <Link href="/admin/tags" className={buttonClass({ variant: "line", size: "sm" })}>
              Tags
            </Link>
            <Link href="/admin/products/new" className={buttonClass({ size: "sm" })}>
              + Add product
            </Link>
          </>
        }
      >
        <nav aria-label="Product lists" className="flex overflow-x-auto">
          {(Object.keys(ADMIN_PRODUCT_TABS) as AdminProductTab[]).map((t) => (
            <Link
              key={t}
              href={href({ tab: t === "all" ? undefined : t, page: undefined })}
              aria-current={t === tab ? "page" : undefined}
              className={`mr-5 inline-flex shrink-0 items-center gap-2 border-b-2 px-1 py-3 text-sm font-semibold no-underline ${t === tab ? "border-gold text-espresso" : "border-transparent text-muted hover:text-espresso"}`}
            >
              {ADMIN_PRODUCT_TABS[t]}{" "}
              <span className="rounded-full bg-chip-mute px-2 py-0.5 text-xs text-chip-mute-fg">
                {result.counts[t]}
              </span>
            </Link>
          ))}
        </nav>
      </PageHeader>

      <PageBody>
        <form action="/admin/products" className="flex flex-wrap gap-2.5">
          {tab !== "all" && <input type="hidden" name="tab" value={tab} />}
          <SearchField label="Search products" placeholder="Search name or SKU" defaultValue={q} />
          <select
            name="category"
            defaultValue={category}
            aria-label="Category"
            className="min-h-10 rounded-lg border border-input-line bg-white px-3 text-sm"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            name="visibility"
            defaultValue={visibility ?? ""}
            aria-label="Visibility"
            className="min-h-10 rounded-lg border border-input-line bg-white px-3 text-sm"
          >
            <option value="">Any visibility</option>
            <option value="PUBLISHED">Published</option>
            <option value="HIDDEN">Hidden</option>
          </select>
          <button
            type="submit"
            className="min-h-10 cursor-pointer rounded-lg border border-line-strong bg-white px-4 text-sm font-semibold"
          >
            Filter
          </button>
        </form>

        {result.items.length === 0 ? (
          <EmptyState title="No products here">
            <Link href="/admin/products/new" className="text-gold-text">
              Add a product
            </Link>{" "}
            or change the filters.
          </EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>Category</Th>
                <Th>Shows in</Th>
                <Th>Retail price</Th>
                <Th>MOQ (wholesale)</Th>
                <Th>Visible</Th>
                <Th>
                  <span className="sr-only">Edit</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((p) => (
                <tr key={p.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <span className="relative block size-12 shrink-0 overflow-hidden rounded-lg bg-linen">
                        {p.imageUrl ? (
                          <Image
                            src={p.imageUrl}
                            alt=""
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        ) : (
                          <PhotoPlaceholder className="absolute inset-0 rounded-none text-[8px]">
                            —
                          </PhotoPlaceholder>
                        )}
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <Link
                          href={`/admin/products/${p.id}`}
                          className="font-semibold text-espresso no-underline hover:text-gold-text"
                        >
                          {p.name}
                        </Link>
                        {p.sku && <span className="text-xs text-muted">{p.sku}</span>}
                      </span>
                    </div>
                  </Td>
                  <Td>{p.category}</Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      {CHANNELS.filter((c) => p.channels[c.key]).map((c) => (
                        <Chip key={c.key} tone={c.tone}>
                          {c.label}
                        </Chip>
                      ))}
                    </div>
                  </Td>
                  <Td className="whitespace-nowrap">{p.priceLabel}</Td>
                  <Td className="text-muted">{p.moq ?? "—"}</Td>
                  <Td>
                    {p.archived ? (
                      <Chip tone="bad">Archived</Chip>
                    ) : (
                      <Chip tone={p.status === "PUBLISHED" ? "ok" : "mute"}>
                        {p.status === "PUBLISHED" ? "Published" : "Hidden"}
                      </Chip>
                    )}
                  </Td>
                  <Td>
                    <Link
                      href={`/admin/products/${p.id}`}
                      className={buttonClass({ variant: "text", size: "sm" })}
                    >
                      Edit
                    </Link>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={page} pageCount={result.pageCount} href={(n) => href({ page: n })} />
      </PageBody>
    </>
  );
}
