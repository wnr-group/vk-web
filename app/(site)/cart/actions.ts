"use server";

import { cartSchema } from "@/lib/shop";
import { priceCart, releaseExpiredHolds } from "@/lib/services/shop";

export async function priceCartAction(input: unknown) {
  const parsed = cartSchema.safeParse(input);
  if (!parsed.success) return null;
  await releaseExpiredHolds();
  return priceCart(parsed.data);
}

export type PricedCart = NonNullable<Awaited<ReturnType<typeof priceCartAction>>>;
