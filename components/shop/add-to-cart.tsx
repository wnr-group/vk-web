"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, buttonClass, type ButtonVariant } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import type { CartLine } from "@/lib/shop";
import { addToCart, cartCount, useCart } from "./cart-store";

export function AddToCartButton({
  line,
  label = "Add to cart",
  variant = "dark",
  size = "sm",
  className,
}: {
  line: CartLine;
  label?: string;
  variant?: ButtonVariant;
  size?: "sm" | "md";
  className?: string;
}) {
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const count = cartCount(useCart());
  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={className}
        onClick={() => {
          const problem = addToCart(line);
          setError(problem);
          if (problem) {
            setAdded(false);
            return;
          }
          setAdded(true);
          setTimeout(() => setAdded(false), 4000);
        }}
      >
        {label}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error} <Link href="/cart">View cart</Link>
        </p>
      )}
      {added && (
        <div
          role="status"
          className="fixed bottom-7 left-1/2 z-40 flex -translate-x-1/2 items-center gap-4 rounded-xl bg-espresso px-[18px] py-3.5 text-cream shadow-[0_12px_32px_rgba(0,0,0,.25)]"
        >
          <Icon name="check" className="text-[#8FC79B]" />
          <span className="text-sm">Added to cart</span>
          <Link href="/cart" className={buttonClass({ variant: "gold", size: "sm" })}>
            View cart ({count})
          </Link>
        </div>
      )}
    </>
  );
}
