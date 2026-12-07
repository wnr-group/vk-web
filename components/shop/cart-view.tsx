"use client";

import Image from "next/image";
import Link from "next/link";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { Divider, PhotoPlaceholder } from "@/components/ui/primitives";
import { formatRupees } from "@/lib/format";
import { CHANNEL_PATHS, MAX_CART_LINES } from "@/lib/shop";
import { cartCount, removeLine, setLinePolish, setLineQty } from "./cart-store";
import { QuantityStepper } from "./quantity";
import { usePricedCart } from "./use-priced-cart";

type Row = ReturnType<typeof usePricedCart>["rows"][number];

function unitLabel(row: Row) {
  if (row.channel === "FURNISHED") return `${formatRupees(row.unitPrice)} each · incl. GST`;
  if (row.polish)
    return `${formatRupees(row.unitPrice)} + ${formatRupees(row.polishPrice)} polish each`;
  return `${formatRupees(row.unitPrice)} each · unpolished`;
}

function CartLineCard({ row }: { row: Row }) {
  const href = `${CHANNEL_PATHS[row.channel]}/${row.slug}`;
  const semi = row.channel === "SEMI_FURNISHED";
  return (
    <article className="flex flex-wrap gap-[18px] rounded-xl border border-line bg-card p-[18px]">
      {row.imageUrl ? (
        <Image
          src={row.imageUrl}
          alt={row.name}
          width={120}
          height={120}
          className="size-[120px] flex-none rounded-lg object-cover"
        />
      ) : (
        <PhotoPlaceholder className="size-[120px] flex-none rounded-lg">Photo</PhotoPlaceholder>
      )}
      <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1.5">
        <Chip tone={semi ? "gold" : "ok"} className="self-start">
          {semi ? "Semi-Furnished" : "Furnished"}
        </Chip>
        {row.slug ? (
          <Link href={href} className="text-[17px] font-semibold text-espresso no-underline">
            {row.name}
          </Link>
        ) : (
          <strong>{row.name}</strong>
        )}
        {row.spec && <span className="text-sm text-muted">{row.spec}</span>}
        {semi && row.slug && (
          <span className="flex flex-wrap items-center gap-2 text-sm">
            <strong>Polishing:</strong>
            {row.polish ? `Yes (+ ${formatRupees(row.polishPrice)} each)` : "No — unpolished"}
            <button
              type="button"
              onClick={() => setLinePolish(row.key, !row.polish)}
              className="cursor-pointer border-0 bg-transparent p-0 text-[13px] text-gold-text underline"
            >
              Change
            </button>
          </span>
        )}
        {row.problem && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {row.problem}
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-3.5">
          <QuantityStepper
            value={row.qty}
            max={Math.max(row.qty, Math.min(20, row.maxQty ?? 20))}
            onChange={(n) => setLineQty(row.key, n)}
            label={`Quantity for ${row.name}`}
            compact
          />
          <Button variant="text" size="sm" onClick={() => removeLine(row.key)}>
            Remove
          </Button>
        </div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className="font-serif text-xl font-bold text-wood">
          {row.problem ? "—" : formatRupees(row.lineTotal)}
        </span>
        {!row.problem && <span className="text-xs text-muted">{unitLabel(row)}</span>}
      </div>
    </article>
  );
}

function SummaryRow({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex justify-between text-[15px]">
      <span className="text-muted">{label}</span>
      <span className={muted ? "text-muted" : undefined}>{value}</span>
    </div>
  );
}

export function CartView() {
  const cart = usePricedCart();
  const localCount = cartCount(cart.lines);

  if (!cart.ready || (!cart.loaded && cart.lines.length > 0)) {
    return (
      <div className="flex animate-pulse flex-col gap-6" aria-busy="true">
        <div className="h-10 w-72 rounded bg-line" />
        <div className="flex flex-wrap gap-7">
          <div className="h-[340px] min-w-0 flex-[999_1_600px] rounded-xl bg-line" />
          <div className="h-[340px] flex-[1_1_340px] rounded-xl bg-line" />
        </div>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-[32px] sm:text-[38px]">
        Your cart{" "}
        <span className="font-sans text-lg font-medium text-muted">({localCount} items)</span>
      </h1>

      {cart.lines.length === 0 ? (
        <Card className="flex flex-col items-center gap-3.5 px-6 py-14 text-center">
          <Icon name="cart" size="xl" className="text-[#BFA98A]" />
          <h2 className="text-2xl">Your cart is empty</h2>
          <p className="text-muted">Furnished and Semi-Furnished pieces can be bought online.</p>
          <ButtonLink href="/custom-made/furnished">Browse custom-made</ButtonLink>
        </Card>
      ) : (
        <div className="flex flex-wrap items-start gap-7">
          <div
            className="flex min-w-0 flex-[999_1_600px] flex-col gap-3.5 transition-opacity"
            aria-busy={cart.pending}
          >
            {cart.rows.map((row) => (
              <CartLineCard key={row.key} row={row} />
            ))}
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-[#F3E9D8] px-[18px] py-3.5 text-sm">
              <Icon name="info" className="text-gold-text" />
              <span className="flex-1">
                Want something made to your own design? Free Orders are quoted first — no cart
                needed.
              </span>
              <ButtonLink href="/custom-made/free-order" variant="line" size="sm">
                Start a Free Order
              </ButtonLink>
            </div>
          </div>

          <Card className="flex flex-[1_1_340px] flex-col gap-3 p-[22px]" aria-live="polite">
            <h2 className="text-xl">Order summary</h2>
            <SummaryRow label={`Items (${cart.count})`} value={formatRupees(cart.items)} />
            <SummaryRow label="Polishing" value={formatRupees(cart.polishing)} />
            <SummaryRow label="Shipping" value="At checkout" muted />
            <Divider />
            <div className="flex items-baseline justify-between">
              <span className="font-bold">Subtotal</span>
              <span className="font-serif text-[26px] font-bold text-wood">
                {formatRupees(cart.subtotal)}
              </span>
            </div>
            <span className="text-xs text-muted">Prices include GST.</span>
            {cart.hasProblems && (
              <p role="alert" className="text-sm text-danger">
                {cart.lines.length > MAX_CART_LINES
                  ? `Remove an item to meet the ${MAX_CART_LINES}-item cart limit.`
                  : "Update or remove the items marked in red to continue."}
              </p>
            )}
            {cart.hasProblems || cart.count === 0 ? (
              <Button block disabled>
                Proceed to checkout
              </Button>
            ) : (
              <ButtonLink href="/checkout" block>
                Proceed to checkout
              </ButtonLink>
            )}
            <ButtonLink href="/custom-made/furnished" variant="line" block>
              Continue shopping
            </ButtonLink>
            <div className="flex items-center justify-center gap-2 text-sm text-muted">
              <Icon name="lock" size="s" />
              Secure payment · UPI, cards, net banking
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
