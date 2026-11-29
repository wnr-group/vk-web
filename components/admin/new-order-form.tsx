"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createOrderAction } from "@/app/admin/(panel)/orders/actions";
import { OrderFileUpload } from "@/components/site/order-file-upload";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { OptionCard } from "@/components/ui/option-card";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatRupees } from "@/lib/format";
import { idle, type FormState } from "@/lib/forms";

export type OrderableProduct = {
  id: string;
  name: string;
  inFurnished: boolean;
  inSemiFurnished: boolean;
  furnishedPrice: number | null;
  semiBasePrice: number | null;
  semiPolishPrice: number | null;
};

export type NewOrderPrefill = {
  enquiryRef: string | null;
  phone: string;
  name: string;
  email: string;
  cityPin: string;
  description: string;
  category: "FREE" | "FURNISHED" | "SEMI_FURNISHED";
  productId: string;
  quantity: string;
};

const CATEGORIES = [
  { value: "FURNISHED", title: "Furnished", description: "Ready piece from catalogue" },
  {
    value: "SEMI_FURNISHED",
    title: "Semi-Furnished",
    description: "Catalogue piece + polish choice",
  },
  { value: "FREE", title: "Free Order", description: "Fully custom — describe it" },
] as const;

type Category = (typeof CATEGORIES)[number]["value"];

export function NewOrderForm({
  products,
  prefill,
}: {
  products: OrderableProduct[];
  prefill: NewOrderPrefill;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(createOrderAction, idle);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const base: Record<string, string> = { ...prefill, enquiryRef: prefill.enquiryRef ?? "" };
  const values: Record<string, string> =
    state.status === "error" ? { ...base, ...(state.values ?? {}) } : base;
  const [category, setCategory] = useState<Category>((values.category as Category) || "FREE");
  const [productId, setProductId] = useState(values.productId ?? "");
  const [polish, setPolish] = useState(values.polish === "yes");
  const [quantity, setQuantity] = useState(values.quantity || "1");
  const [uploading, setUploading] = useState(false);
  const [found, setFound] = useState<string | null>(null);
  const [customer, setCustomer] = useState({
    name: values.name ?? "",
    email: values.email ?? "",
    cityPin: values.cityPin ?? "",
  });

  const available = products.filter((p) =>
    category === "FURNISHED"
      ? p.inFurnished
      : category === "SEMI_FURNISHED"
        ? p.inSemiFurnished
        : false,
  );
  const product = available.find((p) => p.id === productId) ?? null;
  const qty = Math.max(1, Number(quantity) || 1);
  const unit = product
    ? category === "FURNISHED"
      ? product.furnishedPrice
      : product.semiBasePrice
    : null;
  const polishPrice =
    product && category === "SEMI_FURNISHED" && polish ? product.semiPolishPrice : null;
  const listTotal = unit == null ? null : (unit + (polishPrice ?? 0)) * qty;

  async function lookup(phone: string) {
    if (phone.replace(/\D/g, "").length < 10) return;
    const res = await fetch(`/api/admin/customers?phone=${encodeURIComponent(phone)}`).catch(
      () => null,
    );
    const data = (await res?.json().catch(() => null)) as {
      customer: { name: string; email: string | null; cityPin: string; orders: number } | null;
    } | null;
    if (!data?.customer) {
      setFound(null);
      return;
    }
    const c = data.customer;
    setFound(`Existing customer — ${c.orders} earlier order${c.orders === 1 ? "" : "s"}`);
    setCustomer((cur) => ({
      name: cur.name || c.name,
      email: cur.email || c.email || "",
      cityPin: cur.cityPin || c.cityPin,
    }));
  }

  return (
    <form action={action} noValidate className="flex max-w-[980px] flex-col gap-5">
      {prefill.enquiryRef && <input type="hidden" name="enquiryRef" value={prefill.enquiryRef} />}

      <Card className="flex flex-col gap-3.5 p-[22px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[19px]">Customer</h2>
          {prefill.enquiryRef && <Chip tone="info">From enquiry {prefill.enquiryRef}</Chip>}
        </div>
        <div className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
          <Field
            id="no-phone"
            label="Phone / WhatsApp"
            required
            error={errors.phone}
            hint={found ?? "Existing customers are found by phone."}
          >
            <Input
              id="no-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              defaultValue={values.phone}
              invalid={!!errors.phone}
              onBlur={(e) => void lookup(e.currentTarget.value)}
              aria-describedby={errors.phone ? "no-phone-error" : "no-phone-hint"}
              required
            />
          </Field>
          <Field id="no-name" label="Name" required error={errors.name}>
            <Input
              id="no-name"
              name="name"
              value={customer.name}
              onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
              invalid={!!errors.name}
              required
            />
          </Field>
          <Field id="no-email" label="Email" error={errors.email}>
            <Input
              id="no-email"
              name="email"
              type="email"
              placeholder="Optional"
              value={customer.email}
              onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
              invalid={!!errors.email}
            />
          </Field>
          <Field id="no-city" label="City & PIN" error={errors.cityPin}>
            <Input
              id="no-city"
              name="cityPin"
              placeholder="Salem 636007"
              value={customer.cityPin}
              onChange={(e) => setCustomer({ ...customer, cityPin: e.target.value })}
            />
          </Field>
        </div>
      </Card>

      <Card className="flex flex-col gap-3.5 p-[22px]">
        <h2 className="text-[19px]">Category</h2>
        <div role="radiogroup" aria-label="Category" className="grid gap-2.5 sm:grid-cols-3">
          {CATEGORIES.map((c) => (
            <OptionCard
              key={c.value}
              name="category"
              value={c.value}
              checked={category === c.value}
              onChange={() => {
                setCategory(c.value);
                setProductId("");
              }}
              title={c.title}
              description={c.description}
            />
          ))}
        </div>

        {category === "FREE" ? (
          <>
            <Field id="no-description" label="What to make" required error={errors.description}>
              <Textarea
                id="no-description"
                name="description"
                defaultValue={values.description}
                invalid={!!errors.description}
                placeholder="e.g. Carved teak name board with family name in Tamil and English, floral border."
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-4">
              <Field id="no-size" label="Size">
                <Input
                  id="no-size"
                  name="sizeText"
                  placeholder="30 × 10 in"
                  defaultValue={values.sizeText}
                />
              </Field>
              <Field id="no-qty" label="Qty" error={errors.quantity}>
                <Input
                  id="no-qty"
                  name="quantity"
                  inputMode="numeric"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  invalid={!!errors.quantity}
                />
              </Field>
              <Field id="no-quoted" label="Quoted price (₹)" error={errors.quotedPrice}>
                <Input
                  id="no-quoted"
                  name="quotedPrice"
                  inputMode="decimal"
                  defaultValue={values.quotedPrice}
                  invalid={!!errors.quotedPrice}
                />
              </Field>
              <Field id="no-advance" label="Advance (₹)" error={errors.advanceReceived}>
                <Input
                  id="no-advance"
                  name="advanceReceived"
                  inputMode="decimal"
                  defaultValue={values.advanceReceived}
                  invalid={!!errors.advanceReceived}
                />
              </Field>
            </div>
            <OrderFileUpload
              variant="admin"
              inputId="no-files"
              label="Attach drawings or photos"
              hint="JPG, PNG or PDF, up to 10 MB each"
              onBusyChange={setUploading}
            />
            {errors.files && <p className="text-sm text-danger">{errors.files}</p>}
          </>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
              <Field id="no-product" label="Product" required error={errors.productId}>
                <Select
                  id="no-product"
                  name="productId"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  invalid={!!errors.productId}
                >
                  <option value="">Choose a product…</option>
                  {available.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field id="no-qty2" label="Qty" error={errors.quantity}>
                <Input
                  id="no-qty2"
                  name="quantity"
                  inputMode="numeric"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  invalid={!!errors.quantity}
                />
              </Field>
              <Field id="no-polish" label="Polishing">
                {category === "SEMI_FURNISHED" ? (
                  <Select
                    id="no-polish"
                    name="polish"
                    value={polish ? "yes" : "no"}
                    onChange={(e) => setPolish(e.target.value === "yes")}
                  >
                    <option value="no">No</option>
                    <option value="yes">
                      Yes
                      {product?.semiPolishPrice
                        ? ` (+${formatRupees(product.semiPolishPrice)})`
                        : ""}
                    </option>
                  </Select>
                ) : (
                  <>
                    <input type="hidden" name="polish" value="" />
                    <Input id="no-polish" value="Not applicable" disabled readOnly />
                  </>
                )}
              </Field>
            </div>
            {available.length === 0 && (
              <p className="text-sm text-danger">
                No products are marked for this category yet.{" "}
                <Link href="/admin/products" className="text-gold-text">
                  Choose “Where it shows” on a product
                </Link>
                .
              </p>
            )}
            <p className="text-[13px] text-muted">
              {product
                ? listTotal != null
                  ? `List price: ${formatRupees(listTotal)}${qty > 1 ? ` for ${qty}` : ""} (from Admin › Custom-made pricing). Leave the quoted price empty to use it.`
                  : "This product is “Get Quote” — enter the quoted price."
                : "Price is taken from the category price list (Admin › Custom-made pricing)."}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="no-quoted2" label="Quoted price (₹)" error={errors.quotedPrice}>
                <Input
                  id="no-quoted2"
                  name="quotedPrice"
                  inputMode="decimal"
                  placeholder={listTotal != null ? String(listTotal / 100) : ""}
                  defaultValue={values.quotedPrice}
                  invalid={!!errors.quotedPrice}
                />
              </Field>
              <Field id="no-advance2" label="Advance (₹)" error={errors.advanceReceived}>
                <Input
                  id="no-advance2"
                  name="advanceReceived"
                  inputMode="decimal"
                  defaultValue={values.advanceReceived}
                  invalid={!!errors.advanceReceived}
                />
              </Field>
            </div>
            <input type="hidden" name="files" value="[]" />
          </>
        )}
      </Card>

      <Card className="flex flex-col gap-3.5 p-[22px]">
        <h2 className="text-[19px]">Start status &amp; customer link</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field id="no-status" label="Order status">
            <Select id="no-status" name="status" defaultValue={values.status || "CONFIRMED"}>
              <option value="CONFIRMED">Confirmed</option>
              <option value="RECEIVED">Received</option>
            </Select>
          </Field>
          <Field id="no-ready" label="Promised ready date" error={errors.promisedReadyDate}>
            <Input
              id="no-ready"
              name="promisedReadyDate"
              type="date"
              defaultValue={values.promisedReadyDate}
            />
          </Field>
          {prefill.enquiryRef ? (
            <input type="hidden" name="source" value="ENQUIRY" />
          ) : (
            <Field id="no-source" label="Order came by">
              <Select id="no-source" name="source" defaultValue={values.source || "PHONE"}>
                <option value="PHONE">Phone call</option>
                <option value="WHATSAPP">WhatsApp</option>
                <option value="WORKSHOP">Visit to the workshop</option>
              </Select>
            </Field>
          )}
        </div>
        <Checkbox
          id="no-share"
          name="shareLink"
          defaultChecked
          label="Create private tracking link and send it to the customer (WhatsApp button on the next screen; emailed too if there is an email)"
        />
        <Checkbox
          id="no-work"
          name="goToWork"
          defaultChecked
          label="Go to work allocation after saving"
        />
      </Card>

      {state.status === "error" && (
        <p
          role="alert"
          className="rounded-[10px] border border-danger-line bg-chip-bad px-4 py-3 text-sm text-danger"
        >
          {state.message}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <SubmitButton disabled={pending || uploading}>
          {pending ? "Creating…" : uploading ? "Uploading files…" : "Create order"}
        </SubmitButton>
        <Link href="/admin/orders" className={buttonClass({ variant: "line" })}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
