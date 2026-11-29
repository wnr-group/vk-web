import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AutoSubmitForm, AutoSubmitSelect } from "@/components/site/auto-submit";
import { CatalogueCard } from "@/components/site/catalogue-card";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icons";
import { pillClass } from "@/components/ui/pill";
import { Container } from "@/components/ui/primitives";
import { SORTS, type FilterGroup, type SortKey } from "@/lib/catalog";
import {
  countByCategory,
  countByFilterOption,
  listCategories,
  listProducts,
} from "@/lib/services/catalog";

export const metadata: Metadata = {
  title: "Products & Carvings",
  description: "Plywood, veneers, carved doors, wall panels, deity carvings and pooja mandirs.",
};

type Params = Record<string, string | string[] | undefined>;

const FORM_ID = "catalogue";

function one(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

function many(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v : v ? [v] : []).filter(Boolean);
}

function href(params: {
  category?: string;
  tag?: string;
  q?: string;
  f?: string[];
  sort?: string;
  page?: number;
}) {
  const sp = new URLSearchParams();
  if (params.category) sp.set("category", params.category);
  if (params.tag) sp.set("tag", params.tag);
  if (params.q) sp.set("q", params.q);
  params.f?.forEach((f) => sp.append("f", f));
  if (params.sort && params.sort !== "featured") sp.set("sort", params.sort);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  const s = sp.toString();
  return s ? `/products?${s}` : "/products";
}

export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <>
      <Container className="flex flex-col gap-5 pt-10">
        <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
          <Link href="/" className="text-gold-text">
            Home
          </Link>{" "}
          / Products &amp; Carvings
        </nav>
      </Container>
      <Suspense fallback={<CatalogueSkeleton />}>
        <Catalogue searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Catalogue({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const category = one(sp.category);
  const tag = one(sp.tag);
  const q = one(sp.q)?.trim() || undefined;
  const filters = many(sp.f);
  const sortParam = one(sp.sort);
  const sort: SortKey = sortParam && sortParam in SORTS ? (sortParam as SortKey) : "featured";
  const page = Math.max(1, Number(one(sp.page)) || 1);

  const [categories, result, categoryCounts] = await Promise.all([
    listCategories(),
    listProducts({ category, tag, q, filters, sort, page }),
    countByCategory({ tag, q, filters }),
  ]);
  const active = categories.find((c) => c.slug === category);
  const groups: FilterGroup[] = active
    ? active.filterGroups
    : Object.values(
        categories
          .flatMap((c) => c.filterGroups)
          .reduce<Record<string, FilterGroup>>((acc, g) => {
            const key = g.name;
            acc[key] = {
              name: g.name,
              options: [...new Set([...(acc[key]?.options ?? []), ...g.options])],
            };
            return acc;
          }, {}),
      );
  const optionCounts = await countByFilterOption({ category, tag, q }, [
    ...new Set(groups.flatMap((g) => g.options)),
  ]);
  const totalAll = categoryCounts.total;
  const heading = tag === "premium" ? "Masterpieces" : (active?.name ?? "Products & Carvings");

  return (
    <>
      <Container className="flex flex-col gap-5 pt-1">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[34px] sm:text-[40px]">{heading}</h1>
            <p className="mt-1.5 text-muted">
              Browse by category. Tap any product for photos, specifications and an enquiry form.
            </p>
          </div>
          <label className="relative min-w-[260px] flex-[0_1_380px]">
            <span className="sr-only">Search products</span>
            <Icon name="search" className="absolute top-3 left-3 text-muted" />
            <input
              form={FORM_ID}
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search plywood, panels, doors…"
              className="block min-h-11 w-full rounded-lg border border-input-line bg-white py-2.5 pr-3 pl-[42px] text-[15px] outline-none focus-visible:border-gold"
            />
          </label>
        </div>
        <nav aria-label="Category" className="flex flex-wrap gap-2">
          <Link
            href={href({ tag, q, f: filters, sort })}
            aria-current={!category ? "true" : undefined}
            className={pillClass(!category)}
          >
            All <span className="ml-1.5 opacity-70">{totalAll}</span>
          </Link>
          {categories
            .map((c) => ({ ...c, matches: categoryCounts.byId[c.id] ?? 0 }))
            .map((c) => (
              <Link
                key={c.slug}
                href={href({ category: c.slug, tag, q, f: filters, sort })}
                aria-current={c.slug === category ? "true" : undefined}
                className={pillClass(c.slug === category)}
              >
                {c.name} <span className="ml-1.5 opacity-70">{c.matches}</span>
              </Link>
            ))}
        </nav>
      </Container>

      <Container className="flex flex-wrap items-start gap-7 pt-7 pb-[88px]">
        <AutoSubmitForm
          id={FORM_ID}
          action="/products"
          label="Filters"
          className="w-full lg:max-w-[280px] lg:flex-[1_1_240px]"
        >
          <Card className="flex flex-col gap-5 p-5">
            <div className="flex items-center justify-between">
              <span className="font-bold">Filters</span>
              <Link href={href({ category, tag })} className="text-sm font-semibold text-gold-text">
                Clear
              </Link>
            </div>
            {category && <input type="hidden" name="category" value={category} />}
            {tag && <input type="hidden" name="tag" value={tag} />}
            {groups.map((g, i) => (
              <fieldset
                key={g.name}
                className={
                  i > 0
                    ? "flex flex-col gap-2.5 border-t border-line pt-5"
                    : "flex flex-col gap-2.5"
                }
              >
                <legend className="mb-1 text-[13px] font-semibold">{g.name}</legend>
                {g.options.map((o) => {
                  const n = optionCounts[o] ?? 0;
                  return (
                    <label
                      key={o}
                      className="flex min-h-7 cursor-pointer items-center gap-2 text-[13px]"
                    >
                      <input
                        type="checkbox"
                        name="f"
                        value={o}
                        defaultChecked={filters.includes(o)}
                        className="size-4 accent-gold-text"
                      />
                      <span className="flex-1">{o}</span>
                      <span className="text-xs text-muted">{n}</span>
                    </label>
                  );
                })}
              </fieldset>
            ))}
            <noscript>
              <button
                type="submit"
                className="min-h-9 w-full rounded-lg bg-gold text-sm font-semibold"
              >
                Apply filters
              </button>
            </noscript>
          </Card>
        </AutoSubmitForm>

        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-[13px] text-muted">
              Showing <strong className="text-espresso">{result.total}</strong> products in{" "}
              {active?.name ?? "all categories"}
              {q && (
                <>
                  {" "}
                  for “{q}” ·{" "}
                  <Link href={href({ category, tag, f: filters, sort })} className="text-gold-text">
                    clear search
                  </Link>
                </>
              )}
            </span>
            <label className="flex items-center gap-2 text-[13px]">
              Sort
              <AutoSubmitSelect
                form={FORM_ID}
                name="sort"
                defaultValue={sort}
                className="min-h-9 rounded-lg border border-input-line bg-white px-2.5 py-1 text-sm"
              >
                {Object.entries(SORTS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </AutoSubmitSelect>
            </label>
          </div>

          {result.items.length > 0 ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-[18px]">
              {result.items.map((p) => (
                <CatalogueCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <Card className="flex flex-col items-center gap-3 p-10 text-center">
              <span className="font-serif text-xl font-semibold">
                No products match these filters
              </span>
              <p className="text-muted">Try another category or clear the filters.</p>
              <Link href="/products" className="font-semibold text-gold-text">
                Show all products
              </Link>
            </Card>
          )}

          {result.pageCount > 1 && (
            <nav aria-label="Pages" className="flex flex-wrap justify-center gap-1.5 pt-4">
              {Array.from({ length: result.pageCount }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={href({ category, tag, q, f: filters, sort, page: n })}
                  aria-current={n === result.page ? "page" : undefined}
                  className={pillClass(n === result.page)}
                >
                  {n}
                </Link>
              ))}
              {result.page < result.pageCount && (
                <Link
                  href={href({ category, tag, q, f: filters, sort, page: result.page + 1 })}
                  className={pillClass()}
                >
                  Next →
                </Link>
              )}
            </nav>
          )}
        </div>
      </Container>
    </>
  );
}

function CatalogueSkeleton() {
  return (
    <Container className="flex animate-pulse flex-col gap-6 pt-1 pb-24" aria-busy="true">
      <div className="h-11 w-72 rounded-lg bg-line" />
      <div className="flex gap-2">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-9 w-24 rounded-full bg-line" />
        ))}
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-[18px]">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-[340px] rounded-xl bg-line" />
        ))}
      </div>
    </Container>
  );
}
