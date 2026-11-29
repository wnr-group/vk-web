"use client";

import clsx from "clsx";
import { useActionState, useCallback, useRef, useState, type ReactNode } from "react";
import { submitFreeOrder } from "@/app/(site)/actions";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { StepDot } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/submit-button";
import { idle, type FormState } from "@/lib/forms";
import { OrderFileUpload, type UploadedFile } from "./order-file-upload";
import { Turnstile } from "./turnstile";

export type FreeOrderOptions = {
  kinds: string[];
  woods: string[];
  finishes: string[];
  budgets: string[];
  formMessage: string;
};

const STEPS = ["Your idea", "Size & material", "Drawings", "Your details"] as const;
const STEP_TITLES = [
  "What would you like made?",
  "Size & material",
  "Upload drawing or photos",
  "Your details",
] as const;
const FIELD_STEP: Record<string, number> = {
  itemType: 1,
  description: 1,
  width: 2,
  height: 2,
  depth: 2,
  sizeUnit: 2,
  quantity: 2,
  wood: 2,
  finish: 2,
  files: 3,
};
const UNITS = ["inches", "feet", "cm", "mm"] as const;
const UNIT_SHORT: Record<string, string> = { inches: "in", feet: "ft", cm: "cm", mm: "mm" };

export function FreeOrderForm({ options }: { options: FreeOrderOptions }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitFreeOrder, idle);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};
  const [step, setStep] = useState(1);
  const [kind, setKind] = useState(values.itemType || options.kinds[0]);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [summary, setSummary] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const [handledAt, setHandledAt] = useState<number | null>(null);

  if (state.status === "error" && state.at !== handledAt) {
    setHandledAt(state.at);
    const first = Object.keys(state.fieldErrors ?? {})
      .map((k) => FIELD_STEP[k] ?? 4)
      .sort()[0];
    if (first) setStep(first);
  }

  const onFiles = useCallback((list: UploadedFile[]) => setFiles(list), []);
  const describedBy = (name: string) => (errors[name] ? `fo-${name}-error` : undefined);

  function buildSummary() {
    const form = formRef.current;
    if (!form) return "";
    const data = new FormData(form);
    const get = (k: string) => String(data.get(k) ?? "").trim();
    const size = [get("width"), get("height"), get("depth")].filter(Boolean).join(" × ");
    const parts = [
      kind,
      size ? `${size} ${UNIT_SHORT[get("sizeUnit")] ?? ""}`.trim() : null,
      get("quantity") && get("quantity") !== "1" ? `qty ${get("quantity")}` : null,
      get("wood"),
      get("finish"),
      files.length ? `${files.length} file${files.length === 1 ? "" : "s"}` : null,
    ];
    return parts.filter(Boolean).join(" · ");
  }

  function goNext() {
    const fieldset = formRef.current?.querySelector<HTMLFieldSetElement>(`[data-step="${step}"]`);
    const invalid = fieldset
      ? Array.from(
          fieldset.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
            "input, textarea, select",
          ),
        ).find((el) => !el.checkValidity())
      : undefined;
    if (invalid) {
      invalid.reportValidity();
      return;
    }
    if (step === 3 && uploading) {
      setStepError("Please wait until your files finish uploading.");
      return;
    }
    setStepError(null);
    const next = Math.min(4, step + 1);
    if (next === 4) setSummary(buildSummary());
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goBack() {
    setStepError(null);
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <form
      ref={formRef}
      action={action}
      noValidate
      className="flex min-w-0 flex-[999_1_600px] flex-col gap-[18px] pb-28 sm:pb-0"
    >
      <div className="flex flex-col gap-2.5 sm:hidden">
        <span className="text-xs text-muted">
          Step {step} of 4 · {STEPS[step - 1]}
        </span>
        <div
          role="progressbar"
          aria-label="Form progress"
          aria-valuemin={1}
          aria-valuemax={4}
          aria-valuenow={step}
          className="grid grid-cols-4 gap-1.5"
        >
          {STEPS.map((s, i) => (
            <span key={s} className={clsx("h-1 rounded-full", i < step ? "bg-gold" : "bg-line")} />
          ))}
        </div>
      </div>

      <Section n={1} step={step} title={STEP_TITLES[0]}>
        <div
          role="radiogroup"
          aria-label="What would you like made?"
          className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
        >
          {options.kinds.map((k) => (
            <label
              key={k}
              className={clsx(
                "inline-flex cursor-pointer items-center justify-center border text-sm font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-gold",
                "min-h-12 rounded-[10px] border-[1.5px] px-3 sm:min-h-9 sm:rounded-full sm:border sm:px-3.5 sm:font-medium",
                kind === k
                  ? "border-gold bg-highlight shadow-[0_0_0_3px_rgba(201,151,58,.18)] sm:border-espresso sm:bg-espresso sm:text-cream sm:shadow-none"
                  : "border-opt-line bg-white text-espresso hover:border-wood sm:border-pill-line",
              )}
            >
              <input
                type="radio"
                name="itemType"
                value={k}
                checked={kind === k}
                onChange={() => setKind(k)}
                className="sr-only"
              />
              {k}
            </label>
          ))}
        </div>
        {errors.itemType && <p className="text-xs text-danger">{errors.itemType}</p>}
        <Field id="fo-description" label="Describe your idea" required error={errors.description}>
          <Textarea
            id="fo-description"
            name="description"
            required
            minLength={10}
            maxLength={2000}
            defaultValue={values.description}
            invalid={!!errors.description}
            aria-describedby={describedBy("description")}
            placeholder="e.g. A pooja room double door with lotus and bell carving, similar to the photo I have uploaded…"
            className="min-h-[140px] sm:min-h-[110px]"
          />
        </Field>
      </Section>

      <Section n={2} step={step} title={STEP_TITLES[1]}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(130px,1fr))]">
          <Field id="fo-width" label="Width" error={errors.width}>
            <Input
              id="fo-width"
              name="width"
              inputMode="decimal"
              placeholder="36"
              defaultValue={values.width}
              invalid={!!errors.width}
            />
          </Field>
          <Field id="fo-height" label="Height" error={errors.height}>
            <Input
              id="fo-height"
              name="height"
              inputMode="decimal"
              placeholder="84"
              defaultValue={values.height}
              invalid={!!errors.height}
            />
          </Field>
          <Field id="fo-depth" label="Depth / thickness" error={errors.depth}>
            <Input
              id="fo-depth"
              name="depth"
              inputMode="decimal"
              placeholder="1.5"
              defaultValue={values.depth}
              invalid={!!errors.depth}
            />
          </Field>
          <Field id="fo-unit" label="Unit">
            <Select id="fo-unit" name="sizeUnit" defaultValue={values.sizeUnit || "inches"}>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            id="fo-quantity"
            label="Quantity"
            error={errors.quantity}
            className="col-span-2 sm:col-span-1"
          >
            <Input
              id="fo-quantity"
              name="quantity"
              inputMode="numeric"
              defaultValue={values.quantity || "1"}
              invalid={!!errors.quantity}
            />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="fo-wood" label="Wood preference">
            <Select id="fo-wood" name="wood" defaultValue={values.wood || options.woods[0]}>
              {options.woods.map((w) => (
                <option key={w}>{w}</option>
              ))}
            </Select>
          </Field>
          <Field id="fo-finish" label="Finish">
            <Select
              id="fo-finish"
              name="finish"
              defaultValue={values.finish || options.finishes[0]}
            >
              {options.finishes.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </Select>
          </Field>
        </div>
      </Section>

      <Section n={3} step={step} title={STEP_TITLES[2]} mobileTitle="Add a drawing or photo">
        <p className="text-[13px] text-muted sm:hidden">Optional, but it helps us quote faster.</p>
        <OrderFileUpload inputId="fo-file" onChange={onFiles} onBusyChange={setUploading} />
        {errors.files && (
          <p role="alert" className="text-sm text-danger">
            {errors.files}
          </p>
        )}
      </Section>

      <Section n={4} step={step} title={STEP_TITLES[3]}>
        <div className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
          <Field id="fo-name" label="Full name" required error={errors.name}>
            <Input
              id="fo-name"
              name="name"
              autoComplete="name"
              placeholder="Your name"
              defaultValue={values.name}
              invalid={!!errors.name}
              aria-describedby={describedBy("name")}
              required
            />
          </Field>
          <Field
            id="fo-phone"
            label="Phone / WhatsApp"
            required
            error={errors.phone}
            hint={<span className="sm:hidden">Your private tracking link is sent here.</span>}
          >
            <Input
              id="fo-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="Your tracking link is sent here"
              defaultValue={values.phone}
              invalid={!!errors.phone}
              aria-describedby={describedBy("phone")}
              required
            />
          </Field>
          <Field id="fo-email" label="Email" error={errors.email}>
            <Input
              id="fo-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              defaultValue={values.email}
              invalid={!!errors.email}
              aria-describedby={describedBy("email")}
            />
          </Field>
          <Field id="fo-city" label="Delivery city & PIN" required error={errors.cityPin}>
            <Input
              id="fo-city"
              name="cityPin"
              autoComplete="address-level2"
              placeholder="Chennai 600113"
              defaultValue={values.cityPin}
              invalid={!!errors.cityPin}
              aria-describedby={describedBy("cityPin")}
              required
            />
          </Field>
          <Field id="fo-needed" label="Needed by" error={errors.neededBy}>
            <Input
              id="fo-needed"
              name="neededBy"
              type="date"
              defaultValue={values.neededBy}
              invalid={!!errors.neededBy}
            />
          </Field>
          <Field id="fo-budget" label="Budget (optional)">
            <Select id="fo-budget" name="budget" defaultValue={values.budget || options.budgets[0]}>
              {options.budgets.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Checkbox
          id="fo-whatsapp"
          name="whatsappOptIn"
          label="Send my private tracking link and updates on WhatsApp and email"
          defaultChecked={state.status === "error" ? values.whatsappOptIn === "on" : true}
        />
        {summary && (
          <div className="flex flex-col gap-1 rounded-xl border border-line bg-sand-2 p-3.5 text-[13px] sm:hidden">
            <strong>Summary</strong>
            <span>{summary}</span>
          </div>
        )}
        <Turnstile />
      </Section>

      {state.status === "error" && (
        <p
          role="alert"
          className="rounded-[10px] border border-danger-line bg-chip-bad px-4 py-3 text-sm text-danger"
        >
          {state.message}
        </p>
      )}
      {stepError && (
        <p role="alert" className="text-sm text-danger sm:hidden">
          {stepError}
        </p>
      )}

      <div className="hidden flex-wrap items-center gap-3.5 sm:flex">
        <SubmitButton disabled={pending || uploading} className="min-w-[240px]">
          {pending ? "Sending…" : uploading ? "Uploading files…" : "Send my order request"}
        </SubmitButton>
        <span className="text-[13px] text-muted">{options.formMessage}</span>
      </div>

      <p className="text-[13px] text-muted sm:hidden">{step === 4 ? options.formMessage : null}</p>

      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2.5 border-t border-line bg-card px-4 pt-3 pb-5 sm:hidden">
        {step > 1 && (
          <Button variant="line" onClick={goBack}>
            Back
          </Button>
        )}
        {step < 4 ? (
          <Button className="flex-1" onClick={goNext}>
            Continue
          </Button>
        ) : (
          <SubmitButton className="flex-1" disabled={pending || uploading}>
            {pending ? "Sending…" : "Send order request"}
          </SubmitButton>
        )}
      </div>
    </form>
  );
}

function Section({
  n,
  step,
  title,
  mobileTitle,
  children,
}: {
  n: number;
  step: number;
  title: string;
  mobileTitle?: string;
  children: ReactNode;
}) {
  return (
    <fieldset
      data-step={n}
      className={clsx(
        "m-0 flex min-w-0 flex-col gap-4 sm:rounded-xl sm:border sm:border-line sm:bg-card sm:p-6",
        step !== n && "max-sm:hidden",
      )}
    >
      <legend className="float-left flex w-full items-center gap-3 p-0">
        <StepDot className="bg-gold text-espresso max-sm:hidden">{n}</StepDot>
        <span className="font-serif text-2xl font-semibold sm:text-xl">
          <span className="max-sm:hidden">{title}</span>
          <span className="sm:hidden">{mobileTitle ?? title}</span>
        </span>
      </legend>
      {children}
    </fieldset>
  );
}
