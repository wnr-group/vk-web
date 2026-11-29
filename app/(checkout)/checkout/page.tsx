import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { Container } from "@/components/ui/primitives";
import { getShopSettings } from "@/lib/services/shop";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function Page() {
  const shop = await getShopSettings();
  return (
    <Container className="flex flex-col gap-5 pt-8 pb-[88px]">
      <Suspense>
        <CheckoutForm
          shop={{
            shippingFee: shop.shippingFee,
            freeShippingAbove: shop.freeShippingAbove,
            deliveryDays: shop.deliveryDays,
            pickupEnabled: shop.pickupEnabled,
            pickupNote: shop.pickupNote,
          }}
        />
      </Suspense>
    </Container>
  );
}
