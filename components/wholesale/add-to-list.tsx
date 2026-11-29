"use client";

import { useState, useTransition } from "react";
import {
  addToQuoteListAction,
  removeFromQuoteListAction,
} from "@/app/(wholesale)/wholesale/actions";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { isBelowMoq } from "@/lib/wholesale";

export function AddToQuoteList({
  productId,
  moq,
  moqText,
  listQuantity,
}: {
  productId: string;
  moq: number | null;
  moqText: string | null;
  listQuantity: number | null;
}) {
  const [quantity, setQuantity] = useState(String(listQuantity ?? moq ?? 1));
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const inList = listQuantity !== null;
  const n = Number(quantity);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-[130px]">
          <label htmlFor="wp-qty" className="mb-1.5 block text-[13px] font-semibold">
            Quantity
          </label>
          <Input
            id="wp-qty"
            inputMode="numeric"
            value={quantity}
            disabled={inList}
            onChange={(e) => setQuantity(e.target.value.replace(/\D/g, "").slice(0, 7))}
          />
        </div>
        <Button
          variant={inList ? "line" : "dark"}
          disabled={pending}
          className={inList ? "border-[#9CC3A3] text-success" : undefined}
          onClick={() =>
            start(async () => {
              const result = inList
                ? await removeFromQuoteListAction(productId)
                : await addToQuoteListAction(productId, quantity);
              setError(result.ok ? null : result.message);
            })
          }
        >
          {inList ? "✓ In quote list" : "Add to quote list"}
        </Button>
        {inList && (
          <ButtonLink href="/wholesale/quote" variant="gold">
            Review &amp; send →
          </ButtonLink>
        )}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : (
        Number.isInteger(n) &&
        n > 0 &&
        isBelowMoq(n, moq) && (
          <p className="text-sm text-[#8A6216]">
            Below the minimum of {moqText} — VK may quote differently.
          </p>
        )
      )}
    </div>
  );
}
