"use client";

import clsx from "clsx";
import { useActionState, useState, useTransition } from "react";
import {
  convertQuoteAction,
  saveQuoteAction,
  setQuoteStatusAction,
} from "@/app/admin/(panel)/quotes/actions";
import { FormStatus } from "@/components/admin/form-status";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Table, Td, Th } from "@/components/ui/table";
import { formatRupees, formatRupeesExact, paiseToRupeesInput, parseRupees } from "@/lib/format";
import { idle, type FormState } from "@/lib/forms";
import { SEND_VIA_LABELS } from "@/lib/wholesale";
import { keepValuesOnSubmit } from "@/lib/keep-values";

const STATUS_BUTTONS = [
  { status: "QUOTED", label: "Mark quoted" },
  { status: "WON", label: "Mark won" },
  { status: "CLOSED", label: "Close" },
] as const;

export function QuoteStatusButtons({
  quoteNo,
  status,
  locked,
}: {
  quoteNo: string;
  status: string;
  locked: boolean;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <div role="group" aria-label="Quote status" className="flex flex-wrap gap-2">
        {STATUS_BUTTONS.map((b) => {
          const on = status === b.status;
          return (
            <button
              key={b.status}
              type="button"
              aria-pressed={on}
              disabled={pending || on || locked}
              onClick={() =>
                start(async () => {
                  const result = await setQuoteStatusAction(quoteNo, b.status);
                  setError(result.ok ? null : result.message);
                })
              }
              className={clsx(
                buttonClass({ variant: "line", size: "sm" }),
                on && "border-gold bg-highlight",
              )}
            >
              {b.label}
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

type Item = {
  id: string;
  name: string;
  spec: string | null;
  moqText: string | null;
  quantity: number;
  unit: string | null;
  unitPrice: number | null;
  retailPrice: number | null;
};

export function QuoteReplyForm({
  quoteNo,
  items,
  buyerNote,
  note,
  validUntil,
  sendVia,
}: {
  quoteNo: string;
  items: Item[];
  buyerNote: string | null;
  note: string;
  validUntil: string;
  sendVia: string;
}) {
  const [state, action, pending] = useActionState<
    FormState<{ sent: boolean; email: string }>,
    FormData
  >(saveQuoteAction.bind(null, quoteNo), idle);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const [prices, setPrices] = useState(() =>
    Object.fromEntries(
      items.map((i) => [i.id, i.unitPrice == null ? "" : paiseToRupeesInput(i.unitPrice)]),
    ),
  );
  const lineTotal = (i: Item) => {
    const p = parseRupees(prices[i.id] ?? "");
    return typeof p === "number" ? p * i.quantity : null;
  };
  const totals = items.map(lineTotal);
  const total = totals.every((t) => t != null) ? totals.reduce((n, t) => n + t!, 0) : null;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form
      action={action}
      onSubmit={keepValuesOnSubmit(action)}
      noValidate
      className="flex flex-col gap-5"
    >
      <Card className="overflow-hidden">
        <h2 className="border-b border-line px-5 py-4 text-[19px]">
          Requested products — enter your prices
        </h2>
        <div className="overflow-x-auto">
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>Qty</Th>
                <Th className="w-[170px]">Unit price (₹)</Th>
                <Th className="text-right">Line total</Th>
              </tr>
            </thead>
            <tbody>
              {items.map((i, n) => (
                <tr key={i.id}>
                  <Td>
                    <span className="font-semibold">{i.name}</span>
                    <div className="text-xs text-muted">
                      {[i.spec, i.moqText ? `MOQ ${i.moqText}` : null].filter(Boolean).join(" · ")}
                    </div>
                  </Td>
                  <Td className="whitespace-nowrap">
                    {i.quantity} {i.unit ?? ""}
                  </Td>
                  <Td>
                    <input type="hidden" name="itemId" value={i.id} />
                    <label htmlFor={`qp-${i.id}`} className="sr-only">
                      Unit price for {i.name}
                    </label>
                    <Input
                      id={`qp-${i.id}`}
                      name={`price-${i.id}`}
                      inputMode="decimal"
                      value={prices[i.id] ?? ""}
                      invalid={!!errors[`price-${i.id}`]}
                      onChange={(e) => setPrices((p) => ({ ...p, [i.id]: e.target.value }))}
                      className="min-h-10"
                      autoFocus={n === 0 && i.unitPrice == null}
                    />
                    <span className="text-xs text-muted">
                      {errors[`price-${i.id}`] ??
                        (i.retailPrice
                          ? `Retail ${formatRupees(i.retailPrice)}`
                          : "No retail price")}
                    </span>
                  </Td>
                  <Td className="text-right font-bold whitespace-nowrap">
                    {totals[n] != null ? formatRupeesExact(totals[n]!) : "—"}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
        <div className="flex justify-between border-t border-line px-5 py-4">
          <span className="font-semibold">Quote total</span>
          <span className="font-bold">{total != null ? formatRupeesExact(total) : "—"}</span>
        </div>
      </Card>

      <Card className="flex flex-col gap-3.5 p-5">
        <h2 className="text-[19px]">Reply to buyer</h2>
        {buyerNote && (
          <p className="rounded-[10px] bg-sand px-3.5 py-3 text-sm">
            <strong>Buyer’s note:</strong> “{buyerNote}”
          </p>
        )}
        <Field id="qr-note" label="Note to buyer" error={errors.note}>
          <Textarea id="qr-note" name="note" rows={3} defaultValue={note} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="qr-valid" label="Valid until" error={errors.validUntil}>
            <Input
              id="qr-valid"
              name="validUntil"
              type="date"
              min={today}
              defaultValue={validUntil}
              invalid={!!errors.validUntil}
            />
          </Field>
          <Field id="qr-via" label="Send via">
            <Select id="qr-via" name="sendVia" defaultValue={sendVia}>
              {Object.entries(SEND_VIA_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <SubmitButton name="intent" value="send" disabled={pending}>
            {pending ? "Saving…" : "Send quote & mark Quoted"}
          </SubmitButton>
          <SubmitButton name="intent" value="draft" variant="line" disabled={pending}>
            Save draft
          </SubmitButton>
        </div>
        <FormStatus state={state} />
      </Card>
    </form>
  );
}

export function ConvertQuoteButton({ quoteNo }: { quoteNo: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-1.5">
      <Button
        block
        disabled={pending}
        onClick={() =>
          start(async () => {
            const result = await convertQuoteAction(quoteNo);
            if (result && !result.ok) setError(result.message);
          })
        }
      >
        {pending ? "Creating order…" : "Convert to order"}
      </Button>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
