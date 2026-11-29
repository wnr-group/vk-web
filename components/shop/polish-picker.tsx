"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Divider, PhotoPlaceholder } from "@/components/ui/primitives";
import { OptionCard } from "@/components/ui/option-card";
import { formatRupees } from "@/lib/format";
import { BuyPanel } from "./buy-panel";

export function PolishPicker({
  productId,
  name,
  image,
  base,
  polishPrice,
  dispatchDays,
  polishDays,
  children,
}: {
  productId: string;
  name: string;
  image: { url: string; alt: string } | null;
  base: number;
  polishPrice: number;
  dispatchDays: number | null;
  polishDays: number | null;
  children: ReactNode;
}) {
  const [polish, setPolish] = useState<boolean | null>(null);
  const [missing, setMissing] = useState(false);
  const lead = (extra: number) => {
    const d = (dispatchDays ?? 3) + extra;
    return `${d}–${d + 1} working days`;
  };

  return (
    <div className="flex flex-wrap items-start gap-10">
      <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-3">
        {image ? (
          <div className="relative h-[340px] overflow-hidden rounded-xl bg-linen sm:h-[520px]">
            <Image
              src={image.url}
              alt={polish ? `${name} — polished finish` : `${name} — carved, unpolished`}
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover transition-[filter]"
              style={{ filter: polish ? "none" : "saturate(.4) brightness(1.12)" }}
            />
          </div>
        ) : (
          <PhotoPlaceholder className="h-[340px] sm:h-[520px]">Photo coming</PhotoPlaceholder>
        )}
        <p className="text-center text-[13px] text-muted">
          {polish ? "Showing: polished finish" : "Showing: as carved, before polishing (preview)"}
        </p>
      </div>
      <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-5">
        {children}
        <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
          <legend className="mb-2.5 text-[15px] font-semibold">
            Polishing <span className="text-required">*</span>{" "}
            <span className="font-normal text-muted">— choose one</span>
          </legend>
          <OptionCard
            name="polish"
            value="no"
            checked={polish === false}
            onChange={() => {
              setPolish(false);
              setMissing(false);
            }}
            title="No — ship unpolished"
            aside="+ ₹0"
            description="Sanded and ready for your own polish or paint. Ships sooner."
          />
          <OptionCard
            name="polish"
            value="yes"
            checked={polish === true}
            onChange={() => {
              setPolish(true);
              setMissing(false);
            }}
            title="Yes — VK polishes it"
            aside={`+ ${formatRupees(polishPrice)}`}
            description={`Melamine polish by our finishing team.${polishDays ? ` Adds ${polishDays} working days.` : ""}`}
          />
          {missing && (
            <p role="alert" className="text-sm text-danger">
              Please choose Yes or No for polishing before adding to cart.
            </p>
          )}
        </fieldset>

        <Card className="flex flex-col gap-2.5 p-[18px]">
          <div className="flex justify-between text-[15px]">
            <span className="text-muted">Base price (semi-furnished)</span>
            <span>{formatRupees(base)}</span>
          </div>
          <div className="flex justify-between text-[15px]">
            <span className="text-muted">Polishing</span>
            <span>
              {polish === true
                ? `+ ${formatRupees(polishPrice)}`
                : polish === false
                  ? "Not added"
                  : "Choose above"}
            </span>
          </div>
          <Divider />
          <div className="flex items-baseline justify-between">
            <span className="font-bold">Total</span>
            <span className="font-serif text-[26px] font-bold text-wood">
              {formatRupees(base + (polish ? polishPrice : 0))}
            </span>
          </div>
          <span className="text-xs text-muted">
            Inclusive of GST. Base and polishing prices are set separately by VK.
          </span>
        </Card>

        <BuyPanel
          productId={productId}
          channel="SEMI_FURNISHED"
          maxQty={20}
          polish={polish}
          onMissingChoice={() => setMissing(true)}
        />

        <Card className="flex gap-3 px-4 py-3.5 text-sm">
          <span className="text-gold-text">◷</span>
          <span>
            <strong>Ships in {lead(polish ? (polishDays ?? 0) : 0)}</strong> · Packed in a wooden
            crate
          </span>
        </Card>
      </div>
    </div>
  );
}
