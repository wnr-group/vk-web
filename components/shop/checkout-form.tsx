"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useActionState, useState, type ReactNode } from "react";
import { checkoutAction } from "@/app/(checkout)/checkout/actions";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox, Field, Input, Select } from "@/components/ui/field";
import { OptionCard } from "@/components/ui/option-card";
import { Divider, PhotoPlaceholder } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatRupees } from "@/lib/format";
import { idle, type FormState } from "@/lib/forms";
import { INDIAN_STATES, shippingFor, type ShopSettings } from "@/lib/shop";
import { rememberCheckout } from "./cart-store";
import { usePricedCart } from "./use-priced-cart";

type CheckoutShop = Pick<
  ShopSettings,
  "shippingFee" | "freeShippingAbove" | "deliveryDays" | "pickupEnabled" | "pickupNote"
>;

const METHODS = [
  { value: "upi", title: "UPI", description: "GPay, PhonePe, Paytm or any UPI app" },
  { value: "card", title: "Debit / credit card", description: "Visa, Mastercard, RuPay" },
  { value: "netbanking", title: "Net banking", description: "All major Indian banks" },
] as const;

const SAVED_KEY = "vk_checkout_v1";
const SAVED_FIELDS = [
  "name",
  "phone",
  "email",
  "delivery",
  "address",
  "city",
  "state",
  "pin",
  "gstin",
];

function readSaved(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(([k, v]) => SAVED_FIELDS.includes(k) && typeof v === "string"),
    ) as Record<string, string>;
  } catch {
    return {};
  }
}

function saveDetails(form: HTMLFormElement) {
  const data = new FormData(form);
  const values = Object.fromEntries(SAVED_FIELDS.map((k) => [k, String(data.get(k) ?? "")]));
  try {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(values));
  } catch (error) {
    void error;
  }
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="m-0 flex flex-col gap-3.5 rounded-xl border border-line bg-card p-6">
      <legend className="float-left w-full p-0 font-serif text-xl font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

export function CheckoutForm({ shop }: { shop: CheckoutShop }) {
  const router = useRouter();
  const [state, action, submitting] = useActionState<FormState, FormData>(async (prev, form) => {
    const result = await checkoutAction(prev, form);
    if (result.status === "error") return result;
    if (result.data) {
      rememberCheckout(result.data.orderNo, String(form.get("cart")));
      router.push(`/checkout/pay/${result.data.token}`);
    }
    return idle;
  }, idle);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const [saved] = useState(() => (typeof window === "undefined" ? {} : readSaved()));
  const values = state.status === "error" ? (state.values ?? {}) : saved;
  const failed = useSearchParams().get("failed") === "1";
  const cart = usePricedCart();
  const [delivery, setDelivery] = useState<"SHIP" | "PICKUP">(
    values.delivery === "PICKUP" && shop.pickupEnabled ? "PICKUP" : "SHIP",
  );
  const [method, setMethod] = useState(values.method || "upi");
  const shipping = shippingFor(cart.subtotal, delivery, shop);
  const shipLabel = shippingFor(cart.subtotal, "SHIP", shop);
  const total = cart.subtotal + shipping;
  const err = (name: string) => errors[name];
  const described = (name: string) => (errors[name] ? `ck-${name}-error` : undefined);

  if (!cart.ready) {
    return (
      <div className="flex animate-pulse flex-wrap gap-7" aria-busy="true">
        <div className="h-[720px] min-w-0 flex-[999_1_600px] rounded-xl bg-line" />
        <div className="h-[480px] flex-[1_1_340px] rounded-xl bg-line" />
      </div>
    );
  }

  if (cart.lines.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-3.5 px-6 py-14 text-center">
        {failed && (
          <p role="alert" className="text-danger">
            Payment didn’t go through. No money was taken.
          </p>
        )}
        <h1 className="text-2xl">Your cart is empty</h1>
        <p className="text-muted">Add a Furnished or Semi-Furnished piece to check out.</p>
        <ButtonLink href="/custom-made/furnished">Browse custom-made</ButtonLink>
      </Card>
    );
  }

  return (
    <>
      <h1 className="sr-only">Checkout</h1>
      {failed && state.status === "idle" && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-[10px] border border-[#E2B2A6] bg-chip-bad px-[18px] py-3.5 text-[#6E2216]"
        >
          <strong>Payment didn’t go through.</strong> No money was taken. Please try again or choose
          another method.
        </div>
      )}
      {state.status === "error" && (
        <div
          role="alert"
          className="rounded-[10px] border border-[#E2B2A6] bg-chip-bad px-[18px] py-3.5 text-[#6E2216]"
        >
          {state.message}
        </div>
      )}
      <form
        action={action}
        onSubmit={(e) => saveDetails(e.currentTarget)}
        noValidate
        className="flex flex-wrap items-start gap-7"
      >
        <input type="hidden" name="cart" value={JSON.stringify(cart.lines)} />
        <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-[18px]">
          <Section title="Contact">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
              <Field id="ck-name" label="Full name" required error={err("name")}>
                <Input
                  id="ck-name"
                  name="name"
                  autoComplete="name"
                  defaultValue={values.name}
                  invalid={!!err("name")}
                  aria-describedby={described("name")}
                />
              </Field>
              <Field id="ck-phone" label="Mobile / WhatsApp" required error={err("phone")}>
                <Input
                  id="ck-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  defaultValue={values.phone}
                  invalid={!!err("phone")}
                  aria-describedby={described("phone")}
                />
              </Field>
              <Field
                id="ck-email"
                label="Email"
                required
                error={err("email")}
                hint="Your receipt and private tracking link are sent here and on WhatsApp."
                className="col-span-full"
              >
                <Input
                  id="ck-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  defaultValue={values.email}
                  invalid={!!err("email")}
                  aria-describedby={described("email") ?? "ck-email-hint"}
                />
              </Field>
            </div>
          </Section>

          <Section title="Delivery">
            <div
              role="radiogroup"
              aria-label="Delivery"
              className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-2.5"
            >
              <OptionCard
                name="delivery"
                value="SHIP"
                checked={delivery === "SHIP"}
                onChange={() => setDelivery("SHIP")}
                title="Ship to my address"
                aside={shipLabel ? formatRupees(shipLabel) : "Free"}
                description={`Crated · ${shop.deliveryDays}`}
              />
              {shop.pickupEnabled && (
                <OptionCard
                  name="delivery"
                  value="PICKUP"
                  checked={delivery === "PICKUP"}
                  onChange={() => setDelivery("PICKUP")}
                  title="Pick up at workshop"
                  aside="Free"
                  description={shop.pickupNote}
                />
              )}
            </div>
            {delivery === "SHIP" && (
              <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
                <Field
                  id="ck-address"
                  label="Address"
                  required
                  error={err("address")}
                  className="col-span-full"
                >
                  <Input
                    id="ck-address"
                    name="address"
                    autoComplete="street-address"
                    defaultValue={values.address}
                    invalid={!!err("address")}
                    aria-describedby={described("address")}
                  />
                </Field>
                <Field id="ck-city" label="City" required error={err("city")}>
                  <Input
                    id="ck-city"
                    name="city"
                    autoComplete="address-level2"
                    defaultValue={values.city}
                    invalid={!!err("city")}
                    aria-describedby={described("city")}
                  />
                </Field>
                <Field id="ck-state" label="State" required error={err("state")}>
                  <Select
                    id="ck-state"
                    name="state"
                    autoComplete="address-level1"
                    defaultValue={values.state || "Tamil Nadu"}
                    invalid={!!err("state")}
                    aria-describedby={described("state")}
                  >
                    {INDIAN_STATES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </Select>
                </Field>
                <Field id="ck-pin" label="PIN code" required error={err("pin")}>
                  <Input
                    id="ck-pin"
                    name="pin"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={6}
                    defaultValue={values.pin}
                    invalid={!!err("pin")}
                    aria-describedby={described("pin")}
                  />
                </Field>
                <Field id="ck-gstin" label="GSTIN (optional)" error={err("gstin")}>
                  <Input
                    id="ck-gstin"
                    name="gstin"
                    placeholder="For a business invoice"
                    defaultValue={values.gstin}
                    invalid={!!err("gstin")}
                    aria-describedby={described("gstin")}
                  />
                </Field>
              </div>
            )}
          </Section>

          <Section title="Payment">
            <div role="radiogroup" aria-label="Payment method" className="flex flex-col gap-2.5">
              {METHODS.map((m) => (
                <OptionCard
                  key={m.value}
                  name="method"
                  value={m.value}
                  checked={method === m.value}
                  onChange={() => setMethod(m.value)}
                  title={m.title}
                  description={m.description}
                />
              ))}
            </div>
            <p className="text-sm text-muted">
              You will complete payment on the secure payment-gateway screen (Razorpay). VK never
              sees your card details.
            </p>
          </Section>
        </div>

        <aside className="flex flex-[1_1_340px] flex-col gap-3.5">
          <Card className="flex flex-col gap-3.5 p-[22px]" aria-busy={cart.pending}>
            <h2 className="text-xl">Order summary</h2>
            {!cart.loaded ? (
              <div className="h-28 animate-pulse rounded-lg bg-line" />
            ) : (
              cart.rows.map((row) => (
                <div key={row.key} className="flex items-center gap-3">
                  {row.imageUrl ? (
                    <Image
                      src={row.imageUrl}
                      alt={row.name}
                      width={56}
                      height={56}
                      className="size-14 flex-none rounded-lg object-cover"
                    />
                  ) : (
                    <PhotoPlaceholder className="size-14 flex-none rounded-lg"> </PhotoPlaceholder>
                  )}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-semibold">{row.name}</span>
                    <span className="text-xs text-muted">
                      {row.channel === "FURNISHED"
                        ? `Furnished · qty ${row.qty}`
                        : `Semi-Furnished · Polish: ${row.polish ? "Yes" : "No"} · qty ${row.qty}`}
                    </span>
                    {row.problem && (
                      <span className="text-xs font-semibold text-danger">{row.problem}</span>
                    )}
                  </div>
                  <span className="text-sm">{formatRupees(row.lineTotal)}</span>
                </div>
              ))
            )}
            <Divider />
            <div className="flex justify-between text-[15px]">
              <span className="text-muted">Subtotal</span>
              <span>{formatRupees(cart.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[15px]">
              <span className="text-muted">Shipping</span>
              <span>{shipping ? formatRupees(shipping) : "Free"}</span>
            </div>
            <Divider />
            <div className="flex items-baseline justify-between">
              <span className="font-bold">Total</span>
              <span className="font-serif text-[26px] font-bold text-wood">
                {formatRupees(total)}
              </span>
            </div>
            <div>
              <Checkbox
                id="ck-terms"
                name="terms"
                defaultChecked={!err("terms")}
                aria-describedby={described("terms")}
                label={
                  <>
                    I agree to the <Link href="/terms">terms</Link>,{" "}
                    <Link href="/shipping-policy">shipping</Link> &amp;{" "}
                    <Link href="/return-policy">returns policy</Link>
                  </>
                }
              />
              {err("terms") && (
                <p id="ck-terms-error" role="alert" className="text-xs text-danger">
                  {err("terms")}
                </p>
              )}
            </div>
            {cart.hasProblems && (
              <p role="alert" className="text-sm text-danger">
                Some items changed. <Link href="/cart">Update your cart</Link> to continue.
              </p>
            )}
            <SubmitButton
              block
              disabled={submitting || !cart.loaded || cart.hasProblems || cart.count === 0}
            >
              {submitting ? "Opening secure payment…" : `Pay ${formatRupees(total)}`}
            </SubmitButton>
            <ButtonLink href="/cart" variant="text" size="sm" className="self-center">
              ← Back to cart
            </ButtonLink>
          </Card>
        </aside>
      </form>
    </>
  );
}
