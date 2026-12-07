"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { priceCartAction, type PricedCart } from "@/app/(site)/cart/actions";
import { lineKey, MAX_CART_LINES } from "@/lib/shop";
import { useCart } from "./cart-store";

const noop = () => () => {};

export function useHydrated() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

export function usePricedCart() {
  const lines = useCart();
  const ready = useHydrated();
  const [priced, setPriced] = useState<{ lines: typeof lines; cart: PricedCart | null } | null>(
    null,
  );

  useEffect(() => {
    if (!ready) return;
    let live = true;
    priceCartAction(lines).then((cart) => {
      if (live) setPriced({ lines, cart });
    });
    return () => {
      live = false;
    };
  }, [lines, ready]);

  const view = useMemo(() => {
    const qty = new Map(lines.map((l) => [lineKey(l), l.qty]));
    const rows = (priced?.cart?.lines ?? [])
      .filter((l) => qty.has(l.key))
      .map((l) => {
        const q = qty.get(l.key)!;
        return { ...l, qty: q, lineTotal: (l.unitPrice + l.polishPrice) * q };
      });
    const valid = rows.filter((l) => !l.problem);
    const items = valid.reduce((n, l) => n + l.unitPrice * l.qty, 0);
    const polishing = valid.reduce((n, l) => n + l.polishPrice * l.qty, 0);
    return {
      rows,
      count: valid.reduce((n, l) => n + l.qty, 0),
      items,
      polishing,
      subtotal: items + polishing,
      hasProblems: lines.length > MAX_CART_LINES || rows.some((l) => l.problem),
    };
  }, [lines, priced]);

  return {
    lines,
    ready,
    loaded: priced !== null,
    pending: !ready || priced?.lines !== lines,
    ...view,
  };
}
