"use client";

import { usePathname } from "next/navigation";

/** Scrolling offers strip above the header on the home page (v4 design). Pauses on hover. */
export function OffersBar({ phone }: { phone: string }) {
  const pathname = usePathname();
  if (pathname !== "/") return null;

  const items = [
    "10% off on every piece — prices already discounted",
    "Free shipping within India",
    "International shipping available — email us for an estimate",
    "Custom carvings made to order, any size",
    `Call or WhatsApp ${phone}`,
  ];
  const row = items.map((text) => (
    <span key={text} className="flex items-center">
      <span className="px-[26px] tracking-[.02em]">{text}</span>
      <span aria-hidden="true" className="text-[10px] text-gold-light">
        ✦
      </span>
    </span>
  ));

  return (
    <div
      role="region"
      aria-label="Offers and shipping"
      className="offers-bar flex h-10 w-full items-center overflow-hidden border-b border-gold-light/25 bg-[#4a2c1c] text-[13.5px] text-cream"
    >
      <div className="offers-track flex w-max items-center whitespace-nowrap">
        {row}
        <span aria-hidden="true" className="flex items-center">
          {row}
        </span>
      </div>
    </div>
  );
}
