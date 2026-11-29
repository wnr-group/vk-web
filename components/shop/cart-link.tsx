"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import { cartCount, useCart } from "./cart-store";

export function CartLink({ className }: { className: string }) {
  const count = cartCount(useCart());
  return (
    <Link href="/cart" aria-label={count ? `Cart, ${count} items` : "Cart"} className={className}>
      <Icon name="cart" />
      {count > 0 && (
        <span className="absolute top-1 right-1 rounded-full bg-gold-text px-[5px] py-px text-[10px] leading-tight text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
