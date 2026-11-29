"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import {
  addToQuoteListAction,
  removeFromQuoteListAction,
} from "@/app/(wholesale)/wholesale/actions";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/field";
import { PhotoPlaceholder } from "@/components/ui/primitives";
import type { WholesaleListItem } from "@/lib/services/wholesale-catalogue";
import { isBelowMoq } from "@/lib/wholesale";

export function CatalogueRow({
  item,
  listQuantity,
}: {
  item: WholesaleListItem;
  listQuantity: number | null;
}) {
  const [quantity, setQuantity] = useState(String(listQuantity ?? item.moq ?? 1));
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const inList = listQuantity !== null;
  const n = Number(quantity);
  const below = Number.isInteger(n) && n > 0 && isBelowMoq(n, item.moq);

  const toggle = () =>
    start(async () => {
      const result = inList
        ? await removeFromQuoteListAction(item.id)
        : await addToQuoteListAction(item.id, quantity);
      setError(result.ok ? null : result.message);
    });

  return (
    <div className="flex flex-wrap items-center gap-[18px] border-b border-[#EFE5D6] px-[18px] py-4 last:border-b-0">
      {item.imageUrl ? (
        <Image
          src={item.imageUrl}
          alt={item.imageAlt}
          width={88}
          height={88}
          className="size-[88px] flex-none rounded-lg object-cover"
        />
      ) : (
        <PhotoPlaceholder className="size-[88px] flex-none rounded-lg"> </PhotoPlaceholder>
      )}
      <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-1">
        <Link
          href={`/wholesale/products/${item.slug}`}
          className="text-base font-semibold text-espresso no-underline hover:text-wood"
        >
          {item.name}
        </Link>
        {item.spec && <span className="text-sm text-muted">{item.spec}</span>}
        <div className="mt-1 flex flex-wrap gap-2">
          {item.moqText && <Chip tone="mute">MOQ {item.moqText}</Chip>}
          <Chip tone="gold">Price on quote</Chip>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-2.5">
        <div className="w-[110px]">
          <label htmlFor={`q-${item.id}`} className="mb-1.5 block text-xs font-semibold">
            Quantity
          </label>
          <Input
            id={`q-${item.id}`}
            inputMode="numeric"
            value={quantity}
            disabled={inList}
            onChange={(e) => setQuantity(e.target.value.replace(/\D/g, "").slice(0, 7))}
          />
        </div>
        {inList ? (
          <Button
            variant="line"
            disabled={pending}
            onClick={toggle}
            className="min-w-[170px] border-[#9CC3A3] text-success"
            aria-label={`Remove ${item.name} from quote list`}
          >
            ✓ In quote list
          </Button>
        ) : (
          <Button variant="dark" disabled={pending} onClick={toggle} className="min-w-[170px]">
            Add to quote list
          </Button>
        )}
      </div>
      {(below || error) && (
        <p
          role={error ? "alert" : "status"}
          className={`basis-full text-xs ${error ? "text-danger" : "text-[#8A6216]"}`}
        >
          {error ?? `Below the minimum of ${item.moqText} — VK may quote differently.`}
        </p>
      )}
    </div>
  );
}
