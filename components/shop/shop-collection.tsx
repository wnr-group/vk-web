import Image from "next/image";
import Link from "next/link";
import { AutoSubmitForm, AutoSubmitSelect } from "@/components/site/auto-submit";
import { Pagination } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { PillLink } from "@/components/ui/pill";
import { Container, PhotoPlaceholder } from "@/components/ui/primitives";
import { listShopProducts, SHOP_SORTS, type ShopSort } from "@/lib/services/shop-catalog";
import { CHANNEL_PATHS, type ShopChannel } from "@/lib/shop";
import { AddToCartButton } from "./add-to-cart";
import { getCopy } from "@/lib/services/copy";

const CHANNEL_STYLE: Record<ShopChannel, { key: string; tone: "ok" | "gold"; banner: string }> = {
  FURNISHED: { key: "furnished", tone: "ok", banner: "bg-success-soft" },
  SEMI_FURNISHED: { key: "semi", tone: "gold", banner: "bg-[#FBF1DC]" },
};

function tabClass(active: boolean) {
  return `mr-5 inline-flex items-center border-b-2 px-1 py-3 text-sm font-semibold no-underline ${active ? "border-gold text-espresso" : "border-transparent text-muted hover:text-espresso"}`;
}

export async function ShopCollection({
  channel,
  page,
  category,
  sort,
}: {
  channel: ShopChannel;
  page: number;
  category?: string;
  sort: ShopSort;
}) {
  const style = CHANNEL_STYLE[channel];
  const text = await getCopy();
  const copy = {
    ...style,
    title: text[`collection.${style.key}.title`],
    blurb: text[`collection.${style.key}.text`],
    tag: text[`collection.${style.key}.tag`],
  };
  const base = CHANNEL_PATHS[channel];
  const { items, total, categories, current, pageCount } = await listShopProducts(channel, { category, sort, page });
  const href = (cat?: string, nextPage = 1) => {
    const params = new URLSearchParams();
    if (nextPage > 1) params.set("page", String(nextPage));
    if (cat) params.set("category", cat);
    if (sort !== "featured") params.set("sort", sort);
    const s = params.toString();
    return s ? `${base}?${s}` : base;
  };

  return (
    <>
      <Container className="flex flex-col gap-[18px] pt-9">
        <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
          <Link href="/" className="text-gold-text">
            Home
          </Link>{" "}
          /{" "}
          <Link href="/custom-made" className="text-gold-text">
            Custom-Made
          </Link>{" "}
          / {copy.title}
        </nav>
        <nav aria-label="Custom-made category" className="flex flex-wrap border-b border-line">
          <Link
            href={CHANNEL_PATHS.FURNISHED}
            aria-current={channel === "FURNISHED" ? "page" : undefined}
            className={tabClass(channel === "FURNISHED")}
          >
            1 · Furnished
          </Link>
          <Link
            href={CHANNEL_PATHS.SEMI_FURNISHED}
            aria-current={channel === "SEMI_FURNISHED" ? "page" : undefined}
            className={tabClass(channel === "SEMI_FURNISHED")}
          >
            2 · Semi-Furnished
          </Link>
          <Link href="/custom-made/free-order" className={tabClass(false)}>
            3 · Free Order →
          </Link>
        </nav>
        <div
          className={`flex flex-wrap items-center justify-between gap-4 rounded-xl px-[22px] py-[18px] ${copy.banner}`}
        >
          <div className="flex max-w-[720px] flex-col gap-1">
            <h1 className="text-[26px] sm:text-[30px]">{copy.title}</h1>
            <p className="text-muted">{copy.blurb}</p>
          </div>
          <Chip tone={copy.tone} className="text-[13px]">
            {copy.tag}
          </Chip>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <nav aria-label="Category" className="flex flex-wrap gap-2">
            <PillLink href={href()} active={!category}>
              All <span className="opacity-70">{total}</span>
            </PillLink>
            {categories.map((c) => (
              <PillLink key={c.slug} href={href(c.slug)} active={category === c.slug}>
                {c.name} <span className="opacity-70">{c.count}</span>
              </PillLink>
            ))}
          </nav>
          <AutoSubmitForm
            id={`sort-${channel}`}
            action={base}
            label="Sort"
            className="flex items-center gap-2 text-[13px]"
          >
            {category && <input type="hidden" name="category" value={category} />}
            <label htmlFor={`sort-${channel}-select`}>Sort</label>
            <AutoSubmitSelect
              id={`sort-${channel}-select`}
              name="sort"
              defaultValue={sort}
              className="min-h-9 rounded-lg border border-input-line bg-white px-2.5 text-sm"
            >
              {Object.entries(SHOP_SORTS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </AutoSubmitSelect>
          </AutoSubmitForm>
        </div>
      </Container>

      <Container className="pt-5 pb-[88px]">
        {items.length === 0 ? (
          <Card className="flex flex-col items-center gap-3 p-10 text-center">
            <span className="font-serif text-lg font-semibold">Nothing here yet</span>
            <p className="text-sm text-muted">
              New pieces are added often. Have a design in mind? Send a Free Order.
            </p>
            <ButtonLink href="/custom-made/free-order" variant="gold" size="sm">
              Start a Free Order
            </ButtonLink>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
            {items.map((p) => {
              const detail = `${base}/${p.slug}`;
              return (
                <Card key={p.id} className="flex flex-col overflow-hidden">
                  <Link
                    href={detail}
                    className="relative block h-[210px] bg-linen"
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    {p.imageUrl ? (
                      <Image
                        src={p.imageUrl}
                        alt=""
                        fill
                        sizes="(min-width: 1280px) 300px, (min-width: 640px) 45vw, 100vw"
                        className="object-cover"
                      />
                    ) : (
                      <PhotoPlaceholder className="absolute inset-0 rounded-none">
                        Photo coming
                      </PhotoPlaceholder>
                    )}
                    <Chip tone={copy.tone} className="absolute top-3 left-3 text-[11px]">
                      {copy.tag}
                    </Chip>
                  </Link>
                  <div className="flex flex-1 flex-col gap-1.5 p-4">
                    <Link
                      href={detail}
                      className="text-base font-semibold text-espresso no-underline hover:text-gold-text"
                    >
                      {p.name}
                    </Link>
                    <span className="text-[13px] text-muted">{p.spec}</span>
                    <div className="mt-1.5 flex items-baseline gap-1.5">
                      <span className="font-serif text-xl font-bold text-wood">{p.priceLabel}</span>
                      <span className="text-xs text-muted">{p.subLabel}</span>
                    </div>
                    <div className="mt-auto flex gap-2 pt-3">
                      {p.action === "buy" && (
                        <AddToCartButton
                          line={{ productId: p.id, channel, polish: false, qty: 1 }}
                          className="flex-1"
                        />
                      )}
                      {p.action === "quote" && (
                        <ButtonLink
                          href={`/contact?product=${p.slug}&type=QUOTE`}
                          variant="gold"
                          size="sm"
                          className="flex-1"
                        >
                          Get Quote
                        </ButtonLink>
                      )}
                      {p.action === "polish" && (
                        <ButtonLink href={detail} variant="dark" size="sm" className="flex-1">
                          Choose polish
                        </ButtonLink>
                      )}
                      <ButtonLink
                        href={detail}
                        variant="line"
                        size="sm"
                        aria-label={`View ${p.name}`}
                      >
                        View
                      </ButtonLink>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
        <Pagination page={current} pageCount={pageCount} href={(n) => href(category, n)} />
      </Container>
    </>
  );
}
