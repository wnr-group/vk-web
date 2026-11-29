"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { buyerLoginAction, registerBuyerAction } from "@/app/(site)/wholesale/actions";
import { Turnstile } from "@/components/site/turnstile";
import { ButtonLink } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { pillClass } from "@/components/ui/pill";
import { StepDot } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/submit-button";
import { idle, type FormState } from "@/lib/forms";
import { BUSINESS_TYPES } from "@/lib/validation/wholesale";
import { BUSINESS_TYPE_LABELS } from "@/lib/wholesale";

function ErrorBox({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-[10px] bg-chip-bad px-3.5 py-3 text-sm text-[#6E2216]">
      {message}
    </div>
  );
}

export function BuyerLoginForm({ notice }: { notice: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(buyerLoginAction, idle);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};
  const message = state.status === "error" ? state.message : notice;
  return (
    <form
      action={action}
      noValidate
      className="flex max-w-[560px] flex-[1_1_420px] flex-col justify-center gap-[18px] px-6 py-10 sm:px-11 sm:py-12"
    >
      <div className="flex flex-col gap-1.5">
        <h2 className="text-[30px]">Wholesale login</h2>
        <p className="text-muted">For approved wholesale buyers only.</p>
      </div>
      {message && <ErrorBox message={message} />}
      <Field id="ws-u" label="Email or mobile number" error={errors.identifier}>
        <Input
          id="ws-u"
          name="identifier"
          autoComplete="username"
          defaultValue={values.identifier}
          invalid={!!errors.identifier}
        />
      </Field>
      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="ws-pw" className="mb-1.5 block text-[13px] font-semibold">
            Password
          </label>
          <Link href="/wholesale/forgot-password" className="text-sm">
            Forgot password?
          </Link>
        </div>
        <Input
          id="ws-pw"
          name="password"
          type="password"
          autoComplete="current-password"
          invalid={!!errors.password}
        />
        {errors.password && <p className="mt-1.5 text-xs text-danger">{errors.password}</p>}
      </div>
      <div>
        <Checkbox
          id="ws-remember"
          name="remember"
          defaultChecked
          label="Keep me signed in on this device"
        />
        <p className="-mt-2 text-xs text-muted">
          Ticked: stay signed in for 7 days. Not ticked: signed out after 20 minutes without
          activity.
        </p>
      </div>
      <Turnstile />
      <SubmitButton block disabled={pending}>
        {pending ? "Logging in…" : "Log in to wholesale"}
      </SubmitButton>
      <hr className="m-0 border-0 border-t border-line" />
      <div className="flex flex-col items-start gap-2.5">
        <span className="font-semibold">New wholesale buyer?</span>
        <span className="text-sm text-muted">
          Apply once. VK reviews and approves every account, usually within 1 working day.
        </span>
        <ButtonLink href="/wholesale/register" variant="line">
          Apply for a wholesale account
        </ButtonLink>
      </div>
      <p className="text-sm text-muted">
        VK staff? Use the <Link href="/staff/login">staff login</Link> instead.
      </p>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="m-0 flex flex-col gap-3.5 rounded-xl border border-line bg-card p-6">
      <legend className="float-left w-full p-0 font-serif text-xl font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

export function BuyerRegisterForm({ interests }: { interests: { slug: string; name: string }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(registerBuyerAction, idle);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};
  const [picked, setPicked] = useState<string[]>([]);
  const err = (k: string) => errors[k];
  const described = (k: string) => (errors[k] ? `r-${k}-error` : undefined);
  const toggle = (slug: string) =>
    setPicked((p) => (p.includes(slug) ? p.filter((s) => s !== slug) : [...p, slug]));

  return (
    <form action={action} noValidate className="flex flex-col gap-[18px]">
      {state.status === "error" && <ErrorBox message={state.message} />}
      <Section title="Business">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3">
          <Field id="r-businessName" label="Business name" required error={err("businessName")}>
            <Input
              id="r-businessName"
              name="businessName"
              autoComplete="organization"
              defaultValue={values.businessName}
              invalid={!!err("businessName")}
              aria-describedby={described("businessName")}
            />
          </Field>
          <Field id="r-businessType" label="Business type" required error={err("businessType")}>
            <Select
              id="r-businessType"
              name="businessType"
              defaultValue={values.businessType || "INTERIOR_FIRM"}
              invalid={!!err("businessType")}
            >
              {BUSINESS_TYPES.map((t) => (
                <option key={t} value={t}>
                  {BUSINESS_TYPE_LABELS[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            id="r-gstin"
            label="GSTIN"
            hint="Optional, but speeds up approval."
            error={err("gstin")}
          >
            <Input
              id="r-gstin"
              name="gstin"
              placeholder="33ABCDE1234F1Z5"
              defaultValue={values.gstin}
              invalid={!!err("gstin")}
              aria-describedby={described("gstin") ?? "r-gstin-hint"}
            />
          </Field>
          <Field id="r-cityState" label="City & state" required error={err("cityState")}>
            <Input
              id="r-cityState"
              name="cityState"
              defaultValue={values.cityState}
              invalid={!!err("cityState")}
              aria-describedby={described("cityState")}
            />
          </Field>
          <Field
            id="r-address"
            label="Business address"
            error={err("address")}
            className="col-span-full"
          >
            <Input
              id="r-address"
              name="address"
              autoComplete="street-address"
              placeholder="Street, area, PIN"
              defaultValue={values.address}
              invalid={!!err("address")}
            />
          </Field>
        </div>
        {interests.length > 0 && (
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="mb-2 text-[13px] font-semibold">Interested in</legend>
            <div className="flex flex-wrap gap-2">
              {interests.map((i) => {
                const on = picked.includes(i.slug);
                return (
                  <button
                    key={i.slug}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(i.slug)}
                    className={pillClass(on)}
                  >
                    {i.name}
                  </button>
                );
              })}
            </div>
            {picked.map((slug) => (
              <input key={slug} type="hidden" name="interests" value={slug} />
            ))}
          </fieldset>
        )}
      </Section>

      <Section title="Contact person & login">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3">
          <Field id="r-contactName" label="Full name" required error={err("contactName")}>
            <Input
              id="r-contactName"
              name="contactName"
              autoComplete="name"
              defaultValue={values.contactName}
              invalid={!!err("contactName")}
              aria-describedby={described("contactName")}
            />
          </Field>
          <Field id="r-mobile" label="Mobile / WhatsApp" required error={err("mobile")}>
            <Input
              id="r-mobile"
              name="mobile"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              defaultValue={values.mobile}
              invalid={!!err("mobile")}
              aria-describedby={described("mobile")}
            />
          </Field>
          <Field id="r-email" label="Email (your login)" required error={err("email")}>
            <Input
              id="r-email"
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={values.email}
              invalid={!!err("email")}
              aria-describedby={described("email")}
            />
          </Field>
          <Field
            id="r-password"
            label="Create password"
            required
            hint="At least 8 characters."
            error={err("password")}
          >
            <Input
              id="r-password"
              name="password"
              type="password"
              autoComplete="new-password"
              invalid={!!err("password")}
              aria-describedby={described("password") ?? "r-password-hint"}
            />
          </Field>
        </div>
        <Field id="r-note" label="Anything we should know?" error={err("note")}>
          <Textarea
            id="r-note"
            name="note"
            rows={3}
            placeholder="Typical monthly volume, projects you supply…"
            defaultValue={values.note}
          />
        </Field>
      </Section>

      <div>
        <Checkbox
          id="r-terms"
          name="terms"
          defaultChecked={!err("terms")}
          label="I confirm this is a business account and agree to VK’s wholesale terms."
        />
        {err("terms") && <p className="text-xs text-danger">{err("terms")}</p>}
      </div>
      <Turnstile />
      <div className="flex flex-wrap items-center gap-3.5">
        <SubmitButton className="min-w-60" disabled={pending}>
          {pending ? "Sending…" : "Submit application"}
        </SubmitButton>
        <span className="text-sm text-muted">
          Already approved? <Link href="/wholesale/login">Log in</Link>
        </span>
      </div>
    </form>
  );
}

export function ApprovalSteps() {
  const steps = [
    { n: "1", label: "Apply", on: true },
    { n: "2", label: "VK reviews", on: false },
    { n: "3", label: "Approved — log in & request quotes", on: false },
  ];
  return (
    <ol
      aria-label="How approval works"
      className="m-0 flex list-none flex-wrap items-center gap-2 p-0 text-sm font-semibold"
    >
      {steps.map((s, i) => (
        <li key={s.n} className="flex items-center gap-2">
          {i > 0 && (
            <span aria-hidden="true" className="text-muted">
              →
            </span>
          )}
          <StepDot className={s.on ? "bg-gold text-espresso" : "bg-[#EFE6D8] text-[#55443A]"}>
            {s.n}
          </StepDot>
          {s.label}
        </li>
      ))}
    </ol>
  );
}
