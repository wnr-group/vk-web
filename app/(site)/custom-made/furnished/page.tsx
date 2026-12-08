import { parsePageNumber } from "@/lib/pagination";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopCollection } from "@/components/shop/shop-collection";
import { Container } from "@/components/ui/primitives";
import { SHOP_SORTS, type ShopSort } from "@/lib/services/shop-catalog";

export const metadata: Metadata = {
  title: "Furnished collection",
  description: "Fully finished, polished pieces ready to ship — buy online.",
};

export default function Page({ searchParams }: PageProps<"/custom-made/furnished">) {
  return (
    <Suspense fallback={<Container className="h-[900px] animate-pulse py-10" aria-busy="true" />}>
      <Collection searchParams={searchParams} />
    </Suspense>
  );
}

async function Collection({
  searchParams,
}: {
  searchParams: PageProps<"/custom-made/furnished">["searchParams"];
}) {
  const sp = await searchParams;
  const sort = (Object.keys(SHOP_SORTS) as ShopSort[]).find((s) => s === sp.sort) ?? "featured";
  const category =
    typeof sp.category === "string" && /^[a-z0-9-]{1,60}$/.test(sp.category)
      ? sp.category
      : undefined;
  return (
    <ShopCollection channel="FURNISHED" category={category} sort={sort} page={parsePageNumber(sp.page)} />
  );
}
