import { parsePageNumber } from "@/lib/pagination";
import clsx from "clsx";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AutoSubmitForm, AutoSubmitSelect } from "@/components/site/auto-submit";
import { PieceCard } from "@/components/site/piece-card";
import { Icon } from "@/components/ui/icons";
import { SORTS, type SortKey } from "@/lib/catalog";
import { listCollectionGroups, listProducts } from "@/lib/services/catalog";

export const metadata: Metadata = {
  title: "The Complete Collection",
  description:
    "Hand-carved wooden deities, sculptures, wall panels and brackets, made by our artisans.",
};

type Params = Record<string, string | string[] | undefined>;
type Query = { group?: string; collection?: string; q?: string; sort?: string; page?: number };

const FORM_ID = "catalogue";
const wrap = "mx-auto max-w-[1272px] px-4 sm:px-6";

function one(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

function href(params: Query) {
  const sp = new URLSearchParams();
  if (params.group) sp.set("group", params.group);
  if (params.collection) sp.set("collection", params.collection);
  if (params.q) sp.set("q", params.q);
  if (params.sort && params.sort !== "featured") sp.set("sort", params.sort);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  const s = sp.toString();
  return s ? `/products?${s}` : "/products";
}

export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <Suspense fallback={<CatalogueSkeleton />}>
      <Catalogue searchParams={searchParams} />
    </Suspense>
  );
}

async function Catalogue({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  // `tag` is the older name for a collection and still arrives from saved links.
  let collection = one(sp.collection) ?? one(sp.tag);
  let group = one(sp.group);
  const category = one(sp.category);
  const q = one(sp.q)?.trim() || undefined;
  const sortParam = one(sp.sort);
  const sort: SortKey = sortParam && Object.hasOwn(SORTS, sortParam) ? (sortParam as SortKey) : "featured";
  const page = parsePageNumber(one(sp.page));

  const groups = await listCollectionGroups();
  const owner = collection
    ? groups.find((g) => g.collections.some((c) => c.slug === collection))
    : undefined;
  if (owner) group = owner.name;
  const activeGroup = groups.find((g) => g.name === group);
  if (!activeGroup) group = undefined;
  const subs = activeGroup?.collections ?? [];
  // The first collection in a group is its "All …" chip, so picking it means the whole group.
  if (collection && subs[0]?.slug === collection && subs.length > 1) collection = undefined;
  const activeCollection = subs.find((c) => c.slug === collection);

  const result = await listProducts({
    group,
    tag: collection,
    category,
    q,
    sort,
    page,
  });
  const { items, total, pageCount } = result;
  const current = result.page;
  const base: Query = { group, collection, q, sort };

  const title =
    activeCollection && subs.length > 1
      ? activeCollection.name
      : (activeGroup?.name ?? (collection ? "Collection" : "The Complete Collection"));
  const crumb = activeCollection?.name ?? activeGroup?.name ?? "All products";

  const pages: (number | "…")[] = [];
  for (let n = 1; n <= pageCount; n++)
    if (n === 1 || n === pageCount || Math.abs(n - current) <= 2) pages.push(n);
    else if (pages.at(-1) !== "…") pages.push("…");

  const first = (current - 1) * 24 + 1;
  const last = Math.min(current * 24, total);

  return (
    <>
      <section className="bg-[radial-gradient(ellipse_60%_80%_at_50%_0%,var(--color-gold-soft),transparent_75%)] pt-11 pb-2">
        <div className={wrap}>
          <nav aria-label="Breadcrumb" className="text-[12.5px] text-faint">
            <Link href="/" className="text-faint no-underline hover:text-wood">
              Home
            </Link>{" "}
            /{" "}
            <Link href="/products" className="text-faint no-underline hover:text-wood">
              Collection
            </Link>{" "}
            / <span className="text-wood">{crumb}</span>
          </nav>
          <div className="mt-[26px] flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-[11.2px] font-medium tracking-[.38em] text-gold-text uppercase">
                Our collections
              </p>
              <h1 className="mt-3.5 font-serif text-[44px] leading-none tracking-[-.025em] text-wood sm:text-6xl">
                {title}
              </h1>
              <p className="mt-3.5 text-[15px] text-muted">
                {total} handcrafted {total === 1 ? "piece" : "pieces"}
              </p>
            </div>
            <AutoSubmitForm
              id={FORM_ID}
              action="/products"
              label="Search and sort the collection"
              className="relative min-w-[260px] flex-[0_1_380px]"
            >
              {group && <input type="hidden" name="group" value={group} />}
              {collection && <input type="hidden" name="collection" value={collection} />}
              <label>
                <span className="sr-only">Search the collection</span>
                <Icon
                  name="search"
                  className="pointer-events-none absolute top-[13px] left-[17px] text-faint"
                />
                <input
                  type="search"
                  name="q"
                  defaultValue={q}
                  placeholder="Search Ganesh, elephant bracket, panel…"
                  className="h-[46px] w-full rounded-full border border-line bg-card pr-5 pl-[46px] text-sm text-ink"
                />
              </label>
            </AutoSubmitForm>
          </div>

          <div
            role="tablist"
            aria-label="Collection"
            className="mt-[30px] flex gap-[30px] overflow-x-auto border-b border-line"
          >
            {[{ name: "All", count: 0 }, ...groups].map((g) => {
              const on = g.name === "All" ? !group : g.name === group;
              return (
                <Link
                  key={g.name}
                  role="tab"
                  aria-selected={on}
                  href={href({ group: g.name === "All" ? undefined : g.name, q, sort })}
                  className={clsx(
                    "relative shrink-0 px-0.5 py-3.5 text-sm whitespace-nowrap no-underline transition-colors duration-300 hover:text-wood",
                    on
                      ? "font-medium text-wood after:absolute after:inset-x-0 after:bottom-1.5 after:h-px after:bg-gold-text"
                      : "text-faint",
                  )}
                >
                  {g.name}
                </Link>
              );
            })}
          </div>

          {subs.length > 1 && activeGroup && (
            <div aria-label="Category" className="mt-[18px] flex flex-wrap gap-2">
              {subs.map((c, i) => {
                const on = i === 0 ? !collection : collection === c.slug;
                return (
                  <Link
                    key={c.slug}
                    aria-current={on || undefined}
                    href={href({
                      group,
                      collection: i === 0 ? undefined : c.slug,
                      q,
                      sort,
                    })}
                    className={clsx(
                      "inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-[13px] no-underline transition-[background-color,color,border-color] duration-250",
                      on
                        ? "border-wood bg-wood text-cream"
                        : "border-wood/20 text-wood hover:border-wood",
                    )}
                  >
                    {c.name}
                    <span className="text-xs opacity-60">
                      {i === 0 ? activeGroup.count : c.count}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className={`${wrap} pt-7 pb-24`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[13px] text-muted" aria-live="polite">
            {total ? `Showing ${first}–${last} of ${total} pieces` : "No pieces found"}
          </span>
          <label className="relative flex items-center gap-2.5 text-[13px] text-muted">
            Sort by
            <AutoSubmitSelect
              form={FORM_ID}
              name="sort"
              defaultValue={sort}
              className="h-[42px] cursor-pointer appearance-none rounded-full border border-line bg-card pr-10 pl-[18px] text-[13.5px] text-ink"
            >
              {Object.entries(SORTS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </AutoSubmitSelect>
            <Icon
              name="chevronDown"
              size="s"
              className="pointer-events-none absolute top-[13px] right-[15px] text-faint"
            />
          </label>
        </div>

        {total === 0 ? (
          <div className="py-20 text-center text-muted">
            <p className="font-serif text-3xl text-wood">
              {q ? `No pieces match “${q}”` : "Nothing here yet"}
            </p>
            <p className="mt-2.5">
              Try another word, or{" "}
              <Link href="/products" className="text-gold-text">
                browse the whole collection
              </Link>
              .
            </p>
          </div>
        ) : (
          <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-7 sm:gap-y-12 lg:grid-cols-4">
            {items.map((p, i) => (
              <PieceCard
                key={p.id}
                product={p}
                className="rv"
                style={{ "--d": `${((i % 4) * 0.06).toFixed(2)}s` } as React.CSSProperties}
              />
            ))}
          </ul>
        )}

        {pageCount > 1 && (
          <nav
            aria-label="Pages"
            className="mt-16 flex flex-wrap items-center justify-center gap-1.5"
          >
            <PageLink to={current > 1 ? href({ ...base, page: current - 1 }) : null}>
              ← Prev
            </PageLink>
            {pages.map((n, i) =>
              n === "…" ? (
                <span key={`gap-${i}`} className="px-2 text-wood">
                  …
                </span>
              ) : (
                <PageLink key={n} to={href({ ...base, page: n })} current={n === current}>
                  {n}
                </PageLink>
              ),
            )}
            <PageLink to={current < pageCount ? href({ ...base, page: current + 1 }) : null}>
              Next →
            </PageLink>
          </nav>
        )}
        <p className="mx-auto mt-10 max-w-[620px] text-center text-[12.5px] leading-[1.7] text-faint">
          Prices include GST. MRP shown struck through; the selling price is after the discount.
          Every piece is hand-carved, so grain and colour vary slightly from the photos.
        </p>
      </section>
    </>
  );
}

function PageLink({
  to,
  current,
  children,
}: {
  to: string | null;
  current?: boolean;
  children: React.ReactNode;
}) {
  const cls = clsx(
    "inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-3 text-sm no-underline",
    current
      ? "border-wood bg-wood text-cream"
      : "border-transparent text-wood hover:border-wood/30",
  );
  if (!to)
    return (
      <span aria-disabled="true" className={clsx(cls, "opacity-35")}>
        {children}
      </span>
    );
  return (
    <Link href={to} aria-current={current ? "page" : undefined} className={cls}>
      {children}
    </Link>
  );
}

function CatalogueSkeleton() {
  return (
    <div className={`${wrap} pt-11 pb-24`} aria-busy="true">
      <div className="h-14 w-72 animate-pulse rounded bg-gold-soft" />
      <ul className="mt-16 grid grid-cols-2 gap-x-7 gap-y-12 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="aspect-[3/4] animate-pulse bg-gold-soft" />
        ))}
      </ul>
    </div>
  );
}
