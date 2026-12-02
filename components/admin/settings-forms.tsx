"use client";

import { useActionState } from "react";
import {
  createAdminAction,
  saveContactAction,
  saveNotificationsAction,
  saveShopSettingsAction,
  saveSocialAction,
  setRoleAction,
  type AdminCredentials,
} from "@/app/admin/(panel)/settings/actions";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormStatus } from "@/components/admin/form-status";
import { idle, type FormState } from "@/lib/forms";
import { paiseToRupeesInput } from "@/lib/format";
import { formatIndianMobile } from "@/lib/phone";
import { INDIAN_STATES, type ShopSettings } from "@/lib/shop";
import { keepValuesOnSubmit } from "@/lib/keep-values";

export function ContactForm({
  values,
}: {
  values: {
    phone: string;
    whatsapp: string;
    addressShort: string;
    addressFull: string;
    hours: string;
  };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveContactAction, idle);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  return (
    <form
      action={action}
      onSubmit={keepValuesOnSubmit(action)}
      noValidate
      className="flex flex-col gap-3"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="c-phone" label="Phone (calls)" error={errors.phone}>
          <Input
            id="c-phone"
            name="phone"
            type="tel"
            defaultValue={values.phone}
            invalid={!!errors.phone}
          />
        </Field>
        <Field id="c-wa" label="WhatsApp number" error={errors.whatsapp}>
          <Input
            id="c-wa"
            name="whatsapp"
            type="tel"
            defaultValue={values.whatsapp}
            invalid={!!errors.whatsapp}
          />
        </Field>
        <Field
          id="c-as"
          label="Short address"
          hint="Footer, e.g. Ambattur Industrial Estate, Chennai"
          error={errors.addressShort}
        >
          <Input
            id="c-as"
            name="addressShort"
            defaultValue={values.addressShort}
            invalid={!!errors.addressShort}
          />
        </Field>
        <Field id="c-hours" label="Opening hours" error={errors.hours}>
          <Input id="c-hours" name="hours" defaultValue={values.hours} invalid={!!errors.hours} />
        </Field>
      </div>
      <Field
        id="c-af"
        label="Full address"
        hint="Contact page and Google Maps link"
        error={errors.addressFull}
      >
        <Input
          id="c-af"
          name="addressFull"
          defaultValue={values.addressFull}
          invalid={!!errors.addressFull}
        />
      </Field>
      <FormStatus state={state} />
      <SubmitButton size="sm" className="self-start" disabled={pending}>
        {pending ? "Saving…" : "Save contact details"}
      </SubmitButton>
    </form>
  );
}

export function SocialForm({ values }: { values: { instagram: string; facebook: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSocialAction, idle);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  return (
    <form
      action={action}
      onSubmit={keepValuesOnSubmit(action)}
      noValidate
      className="flex flex-col gap-3"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="s-ig" label="Instagram link" error={errors.instagram}>
          <Input
            id="s-ig"
            name="instagram"
            placeholder="https://instagram.com/…"
            defaultValue={values.instagram}
            invalid={!!errors.instagram}
          />
        </Field>
        <Field id="s-fb" label="Facebook link" error={errors.facebook}>
          <Input
            id="s-fb"
            name="facebook"
            placeholder="https://facebook.com/…"
            defaultValue={values.facebook}
            invalid={!!errors.facebook}
          />
        </Field>
      </div>
      <FormStatus state={state} />
      <SubmitButton size="sm" className="self-start" disabled={pending}>
        {pending ? "Saving…" : "Save links"}
      </SubmitButton>
    </form>
  );
}

export function NotificationsForm({ emails }: { emails: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveNotificationsAction,
    idle,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  return (
    <form
      action={action}
      onSubmit={keepValuesOnSubmit(action)}
      noValidate
      className="flex flex-col gap-3"
    >
      <Field
        id="n-emails"
        label="VK inboxes"
        hint="One email per line (up to 5). New enquiries — and later orders and quotes — are emailed here."
        error={errors.emails}
      >
        <Textarea
          id="n-emails"
          name="emails"
          defaultValue={emails.join("\n")}
          className="min-h-20"
          invalid={!!errors.emails}
          aria-describedby="n-emails-hint"
        />
      </Field>
      <FormStatus state={state} />
      <SubmitButton size="sm" className="self-start" disabled={pending}>
        {pending ? "Saving…" : "Save inboxes"}
      </SubmitButton>
    </form>
  );
}

export function RoleButton({
  id,
  role,
  label,
}: {
  id: string;
  role: "ADMIN" | "EMPLOYEE";
  label: string;
}) {
  const [state, action, pending] = useActionState<FormState>(
    setRoleAction.bind(null, id, role),
    idle,
  );
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <SubmitButton variant="text" size="sm" disabled={pending}>
        {label}
      </SubmitButton>
      {state.status === "error" && <span className="text-xs text-danger">{state.message}</span>}
    </form>
  );
}

export function CreateAdminForm({ initialPassword }: { initialPassword: string }) {
  const [state, action, pending] = useActionState<FormState<AdminCredentials>, FormData>(
    createAdminAction,
    idle,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};
  if (state.status === "success" && state.data) {
    return (
      <div
        role="status"
        className="flex flex-col gap-1 rounded-[10px] border border-[#B9D3B3] bg-[#EEF5EC] p-4 text-sm"
      >
        <strong>Admin login ready for {state.data.name}</strong>
        <span>
          Login: {formatIndianMobile(state.data.phone)} · {state.data.staffCode}
        </span>
        <span>
          Temporary password: <span className="font-mono font-semibold">{state.data.password}</span>
        </span>
        <span className="text-xs text-muted">
          Shown once. They choose their own password at first login.
        </span>
      </div>
    );
  }
  return (
    <form action={action} noValidate className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="a-name" label="Full name" required error={errors.name}>
          <Input
            id="a-name"
            name="name"
            defaultValue={values.name}
            invalid={!!errors.name}
            required
          />
        </Field>
        <Field id="a-phone" label="Mobile (login)" required error={errors.phone}>
          <Input
            id="a-phone"
            name="phone"
            type="tel"
            defaultValue={values.phone}
            invalid={!!errors.phone}
            required
          />
        </Field>
        <Field id="a-email" label="Email" hint="Needed for password resets" error={errors.email}>
          <Input
            id="a-email"
            name="email"
            type="email"
            defaultValue={values.email}
            invalid={!!errors.email}
          />
        </Field>
        <Field id="a-pw" label="Temporary password" error={errors.tempPassword}>
          <Input
            id="a-pw"
            name="tempPassword"
            defaultValue={values.tempPassword ?? initialPassword}
            className="font-mono"
            invalid={!!errors.tempPassword}
          />
        </Field>
      </div>
      <FormStatus state={state} />
      <SubmitButton size="sm" className="self-start" disabled={pending}>
        {pending ? "Creating…" : "Create admin"}
      </SubmitButton>
    </form>
  );
}

export function ShopSettingsForm({ values }: { values: ShopSettings }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveShopSettingsAction,
    idle,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  return (
    <form
      action={action}
      onSubmit={keepValuesOnSubmit(action)}
      noValidate
      className="flex flex-col gap-4"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Field id="s-fee" label="Shipping fee (₹)" error={errors.shippingFee}>
          <Input
            id="s-fee"
            name="shippingFee"
            inputMode="numeric"
            defaultValue={paiseToRupeesInput(values.shippingFee)}
            invalid={!!errors.shippingFee}
          />
        </Field>
        <Field
          id="s-free"
          label="Free shipping above (₹)"
          hint="Leave empty for never"
          error={errors.freeShippingAbove}
        >
          <Input
            id="s-free"
            name="freeShippingAbove"
            inputMode="numeric"
            defaultValue={paiseToRupeesInput(values.freeShippingAbove)}
            invalid={!!errors.freeShippingAbove}
          />
        </Field>
        <Field id="s-days" label="Delivery time" hint="e.g. 5–8 days" error={errors.deliveryDays}>
          <Input
            id="s-days"
            name="deliveryDays"
            defaultValue={values.deliveryDays}
            invalid={!!errors.deliveryDays}
          />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-end">
        <Checkbox
          id="s-pickup"
          name="pickupEnabled"
          defaultChecked={values.pickupEnabled}
          label="Allow pick-up at workshop (free)"
        />
        <Field id="s-pnote" label="Pick-up note" error={errors.pickupNote}>
          <Input
            id="s-pnote"
            name="pickupNote"
            defaultValue={values.pickupNote}
            invalid={!!errors.pickupNote}
          />
        </Field>
      </div>
      <h3 className="mt-2 font-sans text-base font-bold">Business details for invoices</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="s-legal" label="Legal name" required error={errors.legalName}>
          <Input
            id="s-legal"
            name="legalName"
            defaultValue={values.legalName}
            invalid={!!errors.legalName}
          />
        </Field>
        <Field id="s-gstin" label="GSTIN" error={errors.gstin}>
          <Input
            id="s-gstin"
            name="gstin"
            defaultValue={values.gstin ?? ""}
            invalid={!!errors.gstin}
          />
        </Field>
        <Field
          id="s-addr"
          label="Address"
          required
          error={errors.address}
          className="sm:col-span-2"
        >
          <Input
            id="s-addr"
            name="address"
            defaultValue={values.address}
            invalid={!!errors.address}
          />
        </Field>
        <Field id="s-state" label="State" required error={errors.state}>
          <Select id="s-state" name="state" defaultValue={values.state} invalid={!!errors.state}>
            {INDIAN_STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field
          id="s-gst"
          label="Default GST rate (%)"
          hint="Used when a product has no rate of its own"
          error={errors.defaultGstRatePct}
        >
          <Input
            id="s-gst"
            name="defaultGstRatePct"
            inputMode="decimal"
            defaultValue={values.defaultGstRatePct}
            invalid={!!errors.defaultGstRatePct}
          />
        </Field>
      </div>
      <FormStatus state={state} />
      <SubmitButton size="sm" className="self-start" disabled={pending}>
        {pending ? "Saving…" : "Save shop settings"}
      </SubmitButton>
    </form>
  );
}
