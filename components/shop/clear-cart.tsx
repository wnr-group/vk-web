"use client";

import { useEffect } from "react";
import { clearPurchasedCart } from "./cart-store";

export function ClearCart({ orderNo }: { orderNo: string }) {
  useEffect(() => {
    clearPurchasedCart(orderNo);
  }, [orderNo]);
  return null;
}
