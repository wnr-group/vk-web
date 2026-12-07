"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import type { ShopChannel } from "@/lib/shop";
import { addToCart } from "./cart-store";
import { QuantityStepper } from "./quantity";

export function BuyPanel({
  productId,
  channel,
  maxQty,
  polish = false,
  onMissingChoice,
}: {
  productId: string;
  channel: ShopChannel;
  maxQty: number;
  polish?: boolean | null;
  onMissingChoice?: () => void;
}) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const soldOut = maxQty < 1;

  function add() {
    if (polish === null) {
      onMissingChoice?.();
      return false;
    }
    const problem = addToCart({ productId, channel, polish: Boolean(polish), qty });
    setError(problem);
    if (problem) setAdded(null);
    return !problem;
  }

  if (soldOut) {
    return (
      <p
        role="status"
        className="rounded-[10px] border border-danger-line bg-chip-bad px-4 py-3 text-sm text-danger"
      >
        Sold out right now. Ask us on WhatsApp — we can carve a similar piece.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        {channel === "FURNISHED" && (
          <QuantityStepper
            value={qty}
            max={Math.min(maxQty, 20)}
            onChange={setQty}
            label="Quantity"
          />
        )}
        <Button
          variant="line"
          className="min-h-[52px] flex-[1_1_160px] text-[14.5px]"
          onClick={() => {
            if (add()) setAdded(qty);
          }}
        >
          Add to cart
        </Button>
        <Button
          className="min-h-[52px] flex-[1_1_160px] text-[14.5px]"
          onClick={() => {
            if (add()) router.push("/checkout");
          }}
        >
          Buy it now
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error} <Link href="/cart">View cart</Link>
        </p>
      )}
      {added !== null && (
        <div
          role="status"
          className="flex animate-drop items-center justify-between gap-3 rounded-[10px] bg-espresso px-3.5 py-3 text-sm text-cream"
        >
          {channel === "FURNISHED"
            ? `Added ${added} to your cart`
            : `Added — ${polish ? "with polishing" : "unpolished"}`}
          <Link href="/cart" className={buttonClass({ variant: "onDark", size: "sm" })}>
            View cart
          </Link>
        </div>
      )}
    </div>
  );
}
