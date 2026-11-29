import type { Metadata } from "next";
import { CartView } from "@/components/shop/cart-view";
import { Container } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default function Page() {
  return (
    <Container className="flex flex-col gap-6 pt-10 pb-[88px]">
      <CartView />
    </Container>
  );
}
