import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icons";
import { Container } from "@/components/ui/primitives";
import { CatalogueRow } from "@/components/wholesale/catalogue-row";
import { requireBuyerPage } from "@/lib/auth/buyer";
import { getQuoteList } from "@/lib/services/quotes";
import { listWholesaleProducts } from "@/lib/services/wholesale-catalogue";
import { firstName } from "@/lib/wholesale";

export const instant = false;

export const metadata: Metadata = { title: "Wholesale catalogue", robots: { index: false } };

export default async function CataloguePage({ searchParams }: PageProps<"/wholesale">) {
  const buyer = await requireBuyerPage();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const category =
    typeof sp.category === "string" && /^[a-z0-9-]{1,60}$/.test(sp.category)
      ? sp.category
      : undefined;
  const [catalogue, list] = await Promise.all([
    listWholesaleProducts({ category, q: q || undefined }),
    getQuoteList(buyer.id),
  ]);
  const inList = new Map(list.items.map((i) => [i.productId, i.quantity]));
  const href = (cat?: string) => {
    const params = new URLSearchParams();
    if (cat) params.set("category", cat);
    if (q) params.set("q", q);
    const s = params.toString();
    return s ? `/wholesale?${s}` : "/wholesale";
  };

  return (
    <>
      <section className="border-b border-line bg-[#F3E9D8]">
        <Container className="flex flex-wrap items-center justify-between gap-4 py-7">
          <div className="flex flex-col gap-1">
            <h1 className="text-[28px] sm:text-[32px]">Wholesale catalogue</h1>
            <p className="text-muted">
              Welcome back, {firstName(buyer.contactName)}. Add products to your quote list — VK
              will send you prices.
            </p>
          </div>
          <form
            action="/wholesale"
            role="search"
            className="relative min-w-[260px] flex-[0_1_380px]"
          >
            {category && <input type="hidden" name="category" value={category} />}
            <Icon name="search" className="absolute top-3 left-3 text-muted" />
            <input
              name="q"
              type="search"
              defaultValue={q}
              aria-label="Search wholesale catalogue"
              placeholder="Search by name, size or grade"
              className="block min-h-11 w-full rounded-lg border border-input-line bg-white py-2 pr-3 pl-[42px] text-[15px] outline-none focus-visible:border-gold"
            />
          </form>
        </Container>
      </section>

      <Container className="flex flex-wrap items-start gap-7 pt-7 pb-[140px]">
        <nav
          aria-label="Categories"
          className="flex max-w-[260px] flex-[1_1_220px] flex-col gap-0.5 rounded-xl border border-line bg-card p-3 max-md:max-w-none"
        >
          {[
            { slug: undefined, name: "All products", count: catalogue.total },
            ...catalogue.categories,
          ].map((c) => {
            const on = c.slug === category;
            return (
              <Link
                key={c.slug ?? "all"}
                href={href(c.slug)}
                aria-current={on ? "true" : undefined}
                className={`flex justify-between rounded-lg px-3.5 py-3 text-sm font-medium no-underline ${on ? "bg-espresso text-cream" : "text-espresso hover:bg-sand"}`}
              >
                {c.name}
                <span className="opacity-75">{c.count}</span>
              </Link>
            );
          })}
        </nav>
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-3.5">
          <div className="flex items-center gap-2 text-sm text-muted">
            <Icon name="info" size="s" />
            Prices are not shown. Each request is quoted individually by VK.
          </div>
          <Card className="overflow-hidden">
            {catalogue.items.length === 0 ? (
              <p className="p-6 text-muted">
                No products match{q ? ` “${q}”` : ""}.{" "}
                <Link href="/wholesale">Show all products</Link>
              </p>
            ) : (
              catalogue.items.map((item) => (
                <CatalogueRow
                  key={`${item.id}:${inList.get(item.id) ?? "out"}`}
                  item={item}
                  listQuantity={inList.get(item.id) ?? null}
                />
              ))
            )}
          </Card>
        </div>
      </Container>

      <div className="fixed inset-x-0 bottom-0 z-50 bg-espresso text-cream shadow-[0_-8px_24px_rgba(0,0,0,.15)] print:hidden">
        <Container className="flex flex-wrap items-center justify-between gap-4 py-3.5">
          <span className="flex items-center gap-2.5">
            <span className="rounded-full bg-gold px-2.5 py-0.5 font-bold text-espresso">
              {list.items.length}
            </span>
            products in your quote list
          </span>
          <ButtonLink href="/wholesale/quote">Review &amp; send Get Quote →</ButtonLink>
        </Container>
      </div>
    </>
  );
}
