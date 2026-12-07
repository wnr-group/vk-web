"use client";

import clsx from "clsx";
import { useActionState, useState, useTransition } from "react";
import {
  addFilesAction,
  addNoteAction,
  cancelOrderAction,
  changeStatusAction,
  emailLinkAction,
  regenerateLinkAction,
  reopenOrderAction,
  savePricingAction,
  saveShipmentAction,
  setLinkActiveAction,
} from "@/app/admin/(panel)/orders/actions";
import { CopyButton } from "@/components/site/copy-button";
import { OrderFileUpload, type UploadedFile } from "@/components/site/order-file-upload";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatRupees, parseRupees } from "@/lib/format";
import { FormStatus } from "@/components/admin/form-status";
import { idle, type FormState } from "@/lib/forms";
import { checkStatusChange, ORDER_STAGES, ORDER_STATUS_LABELS } from "@/lib/orders";
import { whatsappLink } from "@/lib/phone";
import type { OrderStatus, PaymentStatus } from "@prisma/client";

type Ref = { orderId: string; orderNo: string };

export function StatusStepper({
  orderId,
  orderNo,
  status,
  hasEmail,
  paymentStatus,
}: Ref & { status: OrderStatus; hasEmail: boolean; paymentStatus: PaymentStatus }) {
  const [state, action, pending] = useActionState<FormState<{ emailed: boolean }>, FormData>(
    changeStatusAction.bind(null, orderId, orderNo),
    idle,
  );
  const [reopenState, setReopenState] = useState<FormState>(idle);
  const [reopening, startReopen] = useTransition();
  const current = ORDER_STAGES.indexOf(status as (typeof ORDER_STAGES)[number]);

  if (status === "CANCELLED") {
    return (
      <Card className="flex flex-col gap-3 border-danger-line p-5">
        <h2 className="text-[19px]">Order status</h2>
        <Chip tone="bad" className="self-start">
          Cancelled
        </Chip>
        <p className="text-[13px] text-muted">
          The customer&apos;s link shows this order as cancelled.
        </p>
        <Button
          variant="line"
          size="sm"
          className="self-start"
          disabled={reopening}
          onClick={() =>
            startReopen(async () => setReopenState(await reopenOrderAction(orderId, orderNo)))
          }
        >
          {reopening ? "Reopening…" : "Reopen order"}
        </Button>
        <FormStatus state={reopenState} />
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <form action={action} className="flex flex-col gap-3">
        <h2 className="text-[19px]">Order status</h2>
        <span className="text-[13px] text-muted">
          {paymentStatus === "PENDING"
            ? "Waiting for payment before fulfillment."
            : paymentStatus === "REFUNDED"
              ? "Payment refunded. Only existing shipments can be tracked."
              : "Shown to the customer on their link."}
        </span>
        <div className="flex flex-col gap-1.5" role="group" aria-label="Move order to">
          {ORDER_STAGES.map((s, i) => (
            <button
              key={s}
              type="submit"
              name="status"
              value={s}
              disabled={pending || !checkStatusChange(status, s, paymentStatus).ok}
              aria-pressed={i === current}
              className={clsx(
                "flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg border-[1.5px] px-3 text-left text-sm font-medium text-espresso disabled:cursor-default",
                i === current
                  ? "border-gold bg-highlight"
                  : "border-line bg-white hover:border-wood",
              )}
            >
              <span
                className={clsx(
                  "w-[18px] text-center font-bold",
                  i < current ? "text-success" : "text-gold-text",
                )}
                aria-hidden="true"
              >
                {i < current ? "✓" : i === current ? "●" : ""}
              </span>
              {ORDER_STATUS_LABELS[s]}
            </button>
          ))}
        </div>
        <Checkbox
          id="st-notify"
          name="notify"
          defaultChecked={hasEmail}
          disabled={!hasEmail}
          className="min-h-0 text-[13px]"
          label={
            hasEmail
              ? "Email the customer about the change"
              : "No email on this order — share updates on WhatsApp"
          }
        />
        <span className="text-xs text-muted">
          Changing status updates “last updated” on the customer&apos;s link.
        </span>
        <FormStatus state={state} />
      </form>
    </Card>
  );
}

export function PricingForm({
  orderId,
  orderNo,
  quotedPrice,
  advanceReceived,
  promisedReadyDate,
}: Ref & { quotedPrice: string; advanceReceived: string; promisedReadyDate: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    savePricingAction.bind(null, orderId, orderNo),
    idle,
  );
  const [quoted, setQuoted] = useState(quotedPrice);
  const [advance, setAdvance] = useState(advanceReceived);
  const q = parseRupees(quoted);
  const a = parseRupees(advance);
  const balance = typeof q === "number" && a !== "invalid" ? Math.max(0, q - (a ?? 0)) : null;
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};

  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start gap-3">
        <Field
          id="od-quoted"
          label="Quoted price (₹)"
          className="flex-[1_1_180px]"
          error={errors.quotedPrice}
        >
          <Input
            id="od-quoted"
            name="quotedPrice"
            inputMode="decimal"
            value={quoted}
            onChange={(e) => setQuoted(e.target.value)}
            invalid={!!errors.quotedPrice}
          />
        </Field>
        <Field
          id="od-advance"
          label="Advance received (₹)"
          className="flex-[1_1_180px]"
          error={errors.advanceReceived}
          hint={balance != null ? `Balance due ${formatRupees(balance)}` : undefined}
        >
          <Input
            id="od-advance"
            name="advanceReceived"
            inputMode="decimal"
            value={advance}
            onChange={(e) => setAdvance(e.target.value)}
            invalid={!!errors.advanceReceived}
          />
        </Field>
        <Field
          id="od-ready"
          label="Promised ready date"
          className="flex-[1_1_180px]"
          error={errors.promisedReadyDate}
        >
          <Input
            id="od-ready"
            name="promisedReadyDate"
            type="date"
            defaultValue={promisedReadyDate}
          />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton variant="dark" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Save price & date"}
        </SubmitButton>
        <FormStatus state={state} />
      </div>
    </form>
  );
}

export function ShipmentForm({
  orderId,
  orderNo,
  courierName,
  trackingNumber,
}: Ref & { courierName: string; trackingNumber: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveShipmentAction.bind(null, orderId, orderNo),
    idle,
  );
  return (
    <Card className="p-5">
      <form action={action} className="flex flex-col gap-3">
        <h2 className="text-[19px]">Shipment</h2>
        <span className="text-[13px] text-muted">
          Shown on the customer&apos;s link once the order is Shipped.
        </span>
        <Field id="sh-courier" label="Courier">
          <Input
            id="sh-courier"
            name="courierName"
            defaultValue={courierName}
            placeholder="e.g. DTDC, VRL Logistics"
          />
        </Field>
        <Field id="sh-tracking" label="Tracking number">
          <Input id="sh-tracking" name="trackingNumber" defaultValue={trackingNumber} />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton variant="line" size="sm" disabled={pending}>
            {pending ? "Saving…" : "Save shipment"}
          </SubmitButton>
          <FormStatus state={state} />
        </div>
      </form>
    </Card>
  );
}

export function NoteForm({
  orderId,
  orderNo,
  phone,
  firstName,
  trackingUrl,
}: Ref & { phone: string; firstName: string; trackingUrl: string | null }) {
  const [state, action, pending] = useActionState<
    FormState<{ whatsapp: boolean; body: string }>,
    FormData
  >(addNoteAction.bind(null, orderId, orderNo), idle);
  const values = state.status === "error" ? (state.values ?? {}) : {};
  const shared = state.status === "success" && state.data?.whatsapp ? state.data.body : null;
  const message = shared
    ? `Hello ${firstName}, an update on your order ${orderNo}: ${shared}${trackingUrl ? `\n\nFollow it here: ${trackingUrl}` : ""}`
    : null;

  return (
    <form action={action} className="flex flex-col gap-3.5">
      <Field id="nt-body" label="Add a note">
        <Textarea
          key={state.status === "success" ? state.at : "note"}
          id="nt-body"
          name="body"
          defaultValue={values.body}
          className="min-h-20"
          placeholder="e.g. Carving of both shutters is done. Assembly has started."
        />
      </Field>
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
        <Checkbox
          id="nt-visible"
          name="visibleToCustomer"
          defaultChecked
          className="text-[13px]"
          label="Show to customer on tracking link"
        />
        <Checkbox
          id="nt-whatsapp"
          name="sendOnWhatsapp"
          className="text-[13px]"
          label="Also send on WhatsApp"
        />
        <SubmitButton variant="dark" size="sm" className="ml-auto" disabled={pending}>
          {pending ? "Saving…" : "Save note"}
        </SubmitButton>
      </div>
      <FormStatus state={state} />
      {message && (
        <a
          href={whatsappLink(phone, message)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass({ variant: "whatsapp", size: "sm" }, "self-start")}
        >
          <Icon name="whatsapp" size="s" />
          Send this note on WhatsApp
        </a>
      )}
    </form>
  );
}

export function LinkPanel({
  orderId,
  orderNo,
  url,
  active,
  openedText,
  phone,
  firstName,
  hasEmail,
  highlight,
}: Ref & {
  url: string | null;
  active: boolean;
  openedText: string;
  phone: string;
  firstName: string;
  hasEmail: boolean;
  highlight: boolean;
}) {
  const [state, setState] = useState<FormState>(idle);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<FormState>) => start(async () => setState(await fn()));
  const waText = url
    ? `Hello ${firstName}, thank you for your order ${orderNo} with Lakshmi Wood Carvings. Follow your order here: ${url}`
    : "";

  return (
    <Card
      className={clsx(
        "flex flex-col gap-3 p-5",
        !active ? "border-danger-line" : highlight && "border-[1.5px] border-gold bg-[#FFF9EE]",
      )}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-[19px]">Customer private link</h2>
        <button
          type="button"
          role="switch"
          aria-checked={active}
          aria-label="Tracking link active"
          disabled={pending || !url}
          onClick={() => run(() => setLinkActiveAction(orderId, orderNo, !active))}
          className={clsx(
            "relative h-[30px] w-[52px] cursor-pointer rounded-full border-0 p-0 transition-colors disabled:opacity-60",
            active ? "bg-success-strong" : "bg-line-strong",
          )}
        >
          <span
            className={clsx(
              "absolute top-[3px] size-6 rounded-full bg-white shadow transition-[left]",
              active ? "left-[25px]" : "left-[3px]",
            )}
          />
        </button>
      </div>
      <Chip tone={active ? "ok" : "bad"} className="self-start">
        {active ? "Active — customer can view" : "Switched off — link shows “no longer active”"}
      </Chip>
      {highlight && active && (
        <p className="text-[13px] font-semibold">
          Order saved. Send the private link to the customer now:
        </p>
      )}
      {url && (
        <input
          readOnly
          aria-label="Tracking link"
          value={url}
          className={clsx(
            "block min-h-10 w-full rounded-lg border border-input-line bg-white px-3 font-mono text-[13px]",
            !active && "opacity-50",
          )}
        />
      )}
      <div className="grid grid-cols-2 gap-2">
        {url && <CopyButton value={url} size="sm" />}
        {url && active ? (
          <a
            href={whatsappLink(phone, waText)}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass({ variant: "whatsapp", size: "sm" })}
          >
            Send on WhatsApp
          </a>
        ) : (
          <Button variant="whatsapp" size="sm" disabled>
            Send on WhatsApp
          </Button>
        )}
        <Button
          variant="line"
          size="sm"
          disabled={pending || !hasEmail || !active}
          title={hasEmail ? undefined : "No email on this order"}
          onClick={() => run(() => emailLinkAction(orderId, orderNo))}
        >
          Email link
        </Button>
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass({ variant: "line", size: "sm" })}
          >
            Preview
          </a>
        ) : (
          <Button variant="line" size="sm" disabled>
            Preview
          </Button>
        )}
      </div>
      <Button
        variant="text"
        size="sm"
        className="self-start"
        disabled={pending}
        onClick={() => {
          if (window.confirm("Create a new link? The old link will stop working straight away."))
            run(() => regenerateLinkAction(orderId, orderNo));
        }}
      >
        Regenerate link (old one stops working)
      </Button>
      <span className="text-xs text-muted">{openedText}</span>
      <FormStatus state={state} />
    </Card>
  );
}

export function CancelOrder({ orderId, orderNo, hasEmail }: Ref & { hasEmail: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    cancelOrderAction.bind(null, orderId, orderNo),
    idle,
  );
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <Button variant="danger" size="sm" onClick={() => setOpen(true)}>
        Cancel order
      </Button>
    );
  }
  return (
    <form
      action={action}
      className="flex w-full flex-col gap-2.5 rounded-xl border border-danger-line bg-white p-4 sm:w-[380px]"
    >
      <Field id="cx-reason" label="Why is this order cancelled?" required>
        <Textarea
          id="cx-reason"
          name="reason"
          className="min-h-[70px]"
          placeholder="e.g. Customer changed plans"
          required
        />
      </Field>
      {hasEmail && (
        <Checkbox
          id="cx-notify"
          name="notify"
          className="min-h-0 text-[13px]"
          label="Email the customer"
        />
      )}
      <FormStatus state={state} />
      <div className="flex gap-2">
        <SubmitButton variant="danger" size="sm" disabled={pending}>
          {pending ? "Cancelling…" : "Cancel this order"}
        </SubmitButton>
        <Button variant="line" size="sm" onClick={() => setOpen(false)}>
          Keep order
        </Button>
      </div>
    </form>
  );
}

export function AddFiles({ orderId, orderNo }: Ref) {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);
  const [state, setState] = useState<FormState>(idle);
  const [pending, start] = useTransition();

  return (
    <div className="flex flex-col gap-2.5 print:hidden">
      <OrderFileUpload
        variant="admin"
        inputId="od-files"
        label="Add drawings or photos"
        hint="JPG, PNG or PDF, up to 10 MB each"
        onChange={setFiles}
        onBusyChange={setBusy}
        resetKey={round}
        name="newFiles"
      />
      {files.length > 0 && (
        <Button
          variant="dark"
          size="sm"
          className="self-start"
          disabled={busy || pending}
          onClick={() =>
            start(async () => {
              const result = await addFilesAction(orderId, orderNo, files);
              setState(result);
              if (result.status === "success") setRound((r) => r + 1);
            })
          }
        >
          {pending
            ? "Saving…"
            : `Save ${files.length} file${files.length === 1 ? "" : "s"} to this order`}
        </Button>
      )}
      <FormStatus state={state} />
    </div>
  );
}
