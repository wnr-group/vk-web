"use client";

import { SubmitButton } from "@/components/ui/submit-button";
import clsx from "clsx";
import Link from "next/link";
import { useActionState, useState } from "react";
import { submitEnquiry } from "@/app/(site)/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { idle, type FormState } from "@/lib/forms";
import { ENQUIRY_TYPES, type EnquiryTypeKey } from "@/lib/validation/enquiry";
import { Turnstile } from "./turnstile";

type Props =
  | {
      variant: "contact";
      defaultType: EnquiryTypeKey;
      product?: { slug: string; name: string } | null;
      sourcePage: string;
    }
  | {
      variant: "product";
      product: { slug: string; name: string };
      whatsappHref: string;
      sourcePage: string;
    };

export function EnquiryForm(props: Props) {
  const [round, setRound] = useState(0);
  return <EnquiryFormInner key={round} {...props} onReset={() => setRound((r) => r + 1)} />;
}

function EnquiryFormInner(props: Props & { onReset: () => void }) {
  const [state, action, pending] = useActionState<FormState<{ refNo: string }>, FormData>(
    submitEnquiry,
    idle,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};
  const isProduct = props.variant === "product";
  const [type, setType] = useState<EnquiryTypeKey>(
    (values.type as EnquiryTypeKey) || (isProduct ? "PRODUCT" : props.defaultType),
  );
  const describedBy = (name: string) => (errors[name] ? `${idFor(name)}-error` : undefined);
  const idFor = (name: string) => `${props.variant}-${name}`;

  if (state.status === "success") {
    return (
      <Card role="status" className="flex gap-3.5 border-[#B9D3B3] bg-[#EEF5EC] p-[22px]">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success text-white">
          <Icon name="check" />
        </span>
        <div className="flex flex-col gap-1.5">
          <span className="text-[17px] font-bold">Enquiry sent — ref. {state.data?.refNo}</span>
          <span className="text-[13px] text-muted">
            Thank you. If you gave an email we have sent you a copy. VK will reply on phone or
            WhatsApp within 1 working day.
          </span>
          <Button variant="text" size="sm" className="self-start" onClick={props.onReset}>
            Send another enquiry
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <form
      action={action}
      noValidate
      className={clsx(
        "flex flex-col",
        isProduct
          ? "gap-3.5 rounded-xl border border-[#E2C27F] bg-[#FFF9EE] p-[22px]"
          : "gap-[18px] rounded-xl border border-line bg-card p-5 sm:p-7",
      )}
    >
      <input type="hidden" name="sourcePage" value={props.sourcePage} />
      {props.product && <input type="hidden" name="productSlug" value={props.product.slug} />}

      {isProduct ? (
        <>
          <input type="hidden" name="type" value="PRODUCT" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl">Enquire about this product</h2>
            <span className="text-[13px] text-muted">Reply within 1 working day</span>
          </div>
        </>
      ) : (
        <fieldset className="flex flex-col gap-2.5">
          <legend className="mb-1.5 text-[13px] font-semibold">
            What is this about? <span className="text-required">*</span>
          </legend>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {(Object.keys(ENQUIRY_TYPES) as EnquiryTypeKey[]).map((key) => (
              <label
                key={key}
                className="flex cursor-pointer items-center gap-3 rounded-[10px] border-[1.5px] border-opt-line bg-white p-3.5 text-sm font-semibold has-checked:border-gold has-checked:bg-highlight has-checked:shadow-[0_0_0_3px_rgba(201,151,58,.18)] has-focus-visible:outline-2 has-focus-visible:outline-gold"
              >
                <input
                  type="radio"
                  name="type"
                  value={key}
                  checked={type === key}
                  onChange={() => setType(key)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className="flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-line-strong peer-checked:border-gold-text after:hidden after:size-2.5 after:rounded-full after:bg-gold-text peer-checked:after:block"
                />
                {ENQUIRY_TYPES[key]}
              </label>
            ))}
          </div>
          {errors.type && <p className="text-xs text-danger">{errors.type}</p>}
        </fieldset>
      )}

      <div className={clsx("grid gap-3.5", isProduct ? "sm:grid-cols-2" : "sm:grid-cols-2")}>
        <Field
          id={idFor("name")}
          label={isProduct ? "Name" : "Full name"}
          required
          error={errors.name}
        >
          <Input
            id={idFor("name")}
            name="name"
            autoComplete="name"
            placeholder="Your name"
            defaultValue={values.name}
            invalid={!!errors.name}
            aria-describedby={describedBy("name")}
            required
          />
        </Field>
        <Field id={idFor("phone")} label="Phone / WhatsApp" required error={errors.phone}>
          <Input
            id={idFor("phone")}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="10-digit mobile"
            defaultValue={values.phone}
            invalid={!!errors.phone}
            aria-describedby={describedBy("phone")}
            required
          />
        </Field>
        <Field id={idFor("email")} label="Email" error={errors.email}>
          <Input
            id={idFor("email")}
            name="email"
            type="email"
            autoComplete="email"
            placeholder={isProduct ? "you@example.com" : "For your confirmation copy"}
            defaultValue={values.email}
            invalid={!!errors.email}
            aria-describedby={describedBy("email")}
          />
        </Field>
        {isProduct ? (
          <Field id={idFor("quantity")} label="Quantity" error={errors.quantity}>
            <Input
              id={idFor("quantity")}
              name="quantity"
              defaultValue={values.quantity ?? "1"}
              invalid={!!errors.quantity}
            />
          </Field>
        ) : (
          <Field id={idFor("city")} label="City" error={errors.city}>
            <Input
              id={idFor("city")}
              name="city"
              autoComplete="address-level2"
              placeholder="Delivery city"
              defaultValue={values.city}
              invalid={!!errors.city}
            />
          </Field>
        )}
      </div>

      {!isProduct && (
        <Field
          id={idFor("productName")}
          label="Product (optional)"
          hint="Filled in automatically when you come from a product page."
          error={errors.productName}
        >
          <Input
            id={idFor("productName")}
            name="productName"
            defaultValue={values.productName ?? props.product?.name ?? ""}
            aria-describedby={`${idFor("productName")}-hint`}
          />
        </Field>
      )}

      <Field id={idFor("message")} label="Message" required error={errors.message}>
        <Textarea
          id={idFor("message")}
          name="message"
          placeholder={
            isProduct ? "Size, finish, delivery city…" : "Sizes, quantity, finish, timeline…"
          }
          defaultValue={
            values.message ?? (isProduct ? `I'm interested in ${props.product.name}.` : "")
          }
          className={isProduct ? "min-h-[84px]" : undefined}
          invalid={!!errors.message}
          aria-describedby={describedBy("message")}
          required
        />
      </Field>

      {!isProduct && (
        <Checkbox
          id={idFor("whatsapp")}
          name="whatsappOptIn"
          label="Send me updates on WhatsApp about this enquiry"
          defaultChecked
        />
      )}

      <Turnstile />

      {state.status === "error" && (
        <p
          role="alert"
          className="rounded-[10px] border border-danger-line bg-chip-bad px-4 py-3 text-sm text-danger"
        >
          {state.message}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <SubmitButton disabled={pending} className={isProduct ? "flex-[1_1_200px]" : undefined}>
          {pending ? "Sending…" : "Send enquiry"}
        </SubmitButton>
        {isProduct ? (
          <a
            href={props.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 flex-[1_1_200px] items-center justify-center gap-2 rounded-lg border border-whatsapp bg-whatsapp px-5 text-[15px] font-semibold text-white no-underline hover:bg-whatsapp-hover"
          >
            <Icon name="whatsapp" size="s" />
            Ask on WhatsApp
          </a>
        ) : (
          <span className="text-[13px] text-muted">
            Need a custom-made piece?{" "}
            <Link
              href="/custom-made/free-order"
              className="text-gold-text underline underline-offset-2"
            >
              Use the Free Order form
            </Link>{" "}
            to upload a drawing.
          </span>
        )}
      </div>
      <p className="text-xs leading-normal text-muted">
        Protected against spam. Your enquiry is saved and emailed to VK; you get a confirmation
        email.
      </p>
    </form>
  );
}
