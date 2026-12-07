"use client";

import { SubmitButton } from "@/components/ui/submit-button";
import { useActionState } from "react";
import {
  saveFreeOrderAction,
  saveFurnishedAction,
  saveSemiAction,
} from "@/app/admin/(panel)/pricing/actions";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, Td, Th } from "@/components/ui/table";
import { formatRupees } from "@/lib/format";
import { FormStatus } from "@/components/admin/form-status";
import { idle, type FormState } from "@/lib/forms";
import { keepValuesOnSubmit } from "@/lib/keep-values";

const cell = "min-h-10 w-full rounded-lg border border-input-line bg-white px-2.5 text-sm";

export type FurnishedPriceRow = {
  id: string;
  version: string;
  name: string;
  mode: "FIXED" | "QUOTE";
  price: string;
  stock: string;
};

export function FurnishedPricingForm({ rows }: { rows: FurnishedPriceRow[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveFurnishedAction, idle);
  return (
    <form action={action} onSubmit={keepValuesOnSubmit(action)} className="flex flex-col gap-4">
      <Table>
        <thead>
          <tr>
            <Th>Product</Th>
            <Th>Price type</Th>
            <Th>Price (₹, incl. GST)</Th>
            <Th>Stock</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id + r.version}>
              <Td className="font-semibold">
                <input type="hidden" name="id" value={r.id} />
                <input
                  type="hidden"
                  name={`original:${r.id}`}
                  value={JSON.stringify([r.mode, r.price, r.stock])}
                />
                <input type="hidden" name={`version:${r.id}`} value={r.version} />
                <input type="hidden" name={`name:${r.id}`} value={r.name} />
                {r.name}
              </Td>
              <Td>
                <NativeSelect
                  name={`mode:${r.id}`}
                  defaultValue={r.mode}
                  aria-label={`${r.name} price type`}
                  className={cell}
                >
                  <option value="FIXED">Fixed price</option>
                  <option value="QUOTE">Get Quote</option>
                </NativeSelect>
              </Td>
              <Td>
                <input
                  name={`price:${r.id}`}
                  defaultValue={r.price}
                  inputMode="decimal"
                  aria-label={`${r.name} price`}
                  className={cell}
                />
              </Td>
              <Td>
                <input type="hidden" name={`stockWas:${r.id}`} value={r.stock} />
                <input
                  name={`stock:${r.id}`}
                  defaultValue={r.stock}
                  inputMode="numeric"
                  placeholder="Made to order"
                  aria-label={`${r.name} stock`}
                  className={cell}
                />
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      <FormStatus state={state} />
      <SubmitButton className="self-start" disabled={pending || rows.length === 0}>
        {pending ? "Saving…" : "Save Furnished prices"}
      </SubmitButton>
    </form>
  );
}

export type SemiPriceRow = {
  id: string;
  version: string;
  name: string;
  base: string;
  polish: string;
  days: string;
  basePaise: number;
  polishPaise: number;
};

export function SemiPricingForm({ rows }: { rows: SemiPriceRow[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSemiAction, idle);
  return (
    <form action={action} onSubmit={keepValuesOnSubmit(action)} className="flex flex-col gap-4">
      <Table>
        <thead>
          <tr>
            <Th>Product</Th>
            <Th>Base price (₹)</Th>
            <Th>Polishing (₹)</Th>
            <Th>Extra days if polished</Th>
            <Th>Customer pays</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id + r.version}>
              <Td className="font-semibold">
                <input type="hidden" name="id" value={r.id} />
                <input
                  type="hidden"
                  name={`original:${r.id}`}
                  value={JSON.stringify([r.base, r.polish, r.days])}
                />
                <input type="hidden" name={`version:${r.id}`} value={r.version} />
                <input type="hidden" name={`name:${r.id}`} value={r.name} />
                {r.name}
              </Td>
              <Td>
                <input
                  name={`base:${r.id}`}
                  defaultValue={r.base}
                  inputMode="decimal"
                  aria-label={`${r.name} base price`}
                  className={cell}
                />
              </Td>
              <Td>
                <input
                  name={`polish:${r.id}`}
                  defaultValue={r.polish}
                  inputMode="decimal"
                  aria-label={`${r.name} polishing price`}
                  className={cell}
                />
              </Td>
              <Td>
                <input
                  name={`days:${r.id}`}
                  defaultValue={r.days}
                  inputMode="numeric"
                  aria-label={`${r.name} extra days`}
                  className={cell}
                />
              </Td>
              <Td className="text-[13px] whitespace-nowrap text-muted">
                No: {formatRupees(r.basePaise)} · Yes: {formatRupees(r.basePaise + r.polishPaise)}
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      <FormStatus state={state} />
      <SubmitButton className="self-start" disabled={pending || rows.length === 0}>
        {pending ? "Saving…" : "Save Semi-Furnished prices"}
      </SubmitButton>
    </form>
  );
}

export type FreeOrderValues = {
  formMessage: string;
  defaultAdvancePct: string;
  minOrderValue: string;
  replyTarget: string;
  kinds: string;
  woods: string;
  finishes: string;
  budgets: string;
};

const OPTION_LISTS = [
  { name: "kinds", label: "“What would you like made?” choices" },
  { name: "woods", label: "Wood preference choices" },
  { name: "finishes", label: "Finish choices" },
  { name: "budgets", label: "Budget choices" },
] as const;

export function FreeOrderSettingsForm({ values }: { values: FreeOrderValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveFreeOrderAction, idle);
  return (
    <form
      action={action}
      onSubmit={keepValuesOnSubmit(action)}
      className="flex max-w-[640px] flex-col gap-4"
    >
      <Field id="fo-msg" label="Message on the form">
        <Textarea id="fo-msg" name="formMessage" defaultValue={values.formMessage} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field id="fo-adv" label="Default advance (%)">
          <Input
            id="fo-adv"
            name="defaultAdvancePct"
            inputMode="numeric"
            defaultValue={values.defaultAdvancePct}
          />
        </Field>
        <Field id="fo-min" label="Minimum order value (₹)">
          <Input
            id="fo-min"
            name="minOrderValue"
            inputMode="decimal"
            defaultValue={values.minOrderValue}
          />
        </Field>
        <Field id="fo-reply" label="Quote reply target">
          <Select id="fo-reply" name="replyTarget" defaultValue={values.replyTarget}>
            <option>1 working day</option>
            <option>2 working days</option>
          </Select>
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {OPTION_LISTS.map((o) => (
          <Field
            key={o.name}
            id={`fo-${o.name}`}
            label={o.label}
            hint="One option per line, in the order customers see them."
          >
            <Textarea
              id={`fo-${o.name}`}
              name={o.name}
              defaultValue={values[o.name]}
              className="min-h-[150px]"
              aria-describedby={`fo-${o.name}-hint`}
            />
          </Field>
        ))}
      </div>
      <FormStatus state={state} />
      <SubmitButton className="self-start" disabled={pending}>
        {pending ? "Saving…" : "Save Free Order settings"}
      </SubmitButton>
    </form>
  );
}
