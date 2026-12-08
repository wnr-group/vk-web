import { parsePageNumber } from "@/lib/pagination";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopCollection } from "@/components/shop/shop-collection";
import { Container } from "@/components/ui/primitives";
import { SHOP_SORTS, type ShopSort } from "@/lib/services/shop-catalog";

export const metadata: Metadata = {
  title: "Semi-Furnished collection",
  description:
    "Carved pieces finished to the polishing stage — choose polish Yes or No and buy online.",
};

export default function Page({ searchParams }: PageProps<"/custom-made/semi-furnished">) {
  return (
    <Suspense fallback={<Container className="h-[900px] animate-pulse py-10" aria-busy="true" />}>
      <Collection searchParams={searchParams} />
    </Suspense>
  );
}

async function Collection({
  searchParams,
}: {
  searchParams: PageProps<"/custom-made/semi-furnished">["searchParams"];
}) {
  const sp = await searchParams;
  const sort = (Object.keys(SHOP_SORTS) as ShopSort[]).find((s) => s === sp.sort) ?? "featured";
  const category =
    typeof sp.category === "string" && /^[a-z0-9-]{1,60}$/.test(sp.category)
      ? sp.category
      : undefined;
  return (
    <ShopCollection channel="SEMI_FURNISHED" category={category} sort={sort} page={parsePageNumber(sp.page)} />
  );
}
