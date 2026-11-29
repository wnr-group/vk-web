"use client";

import { useActionState, useState } from "react";
import { resendTrackingLink } from "@/app/(site)/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { idle, type FormState } from "@/lib/forms";

export function ResendLinkForm() {
  const [round, setRound] = useState(0);
  return <ResendLinkFormInner key={round} onReset={() => setRound((r) => r + 1)} />;
}

function ResendLinkFormInner({ onReset }: { onReset: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(resendTrackingLink, idle);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};

  if (state.status === "success") {
    return (
      <Card role="status" className="flex flex-col gap-3 border-[#B9D3B3] bg-[#EEF5EC] p-7">
        <h2 className="text-[22px]">Check your email and WhatsApp</h2>
        <p className="text-sm">
          If the order number and phone match our records, the link is on its way to the email on
          that order within a minute. If there is no email on the order, VK will WhatsApp it to that
          phone.
        </p>
        <Button variant="text" size="sm" className="self-start" onClick={onReset}>
          Try a different order
        </Button>
      </Card>
    );
  }

  return (
    <Card className="p-7">
      <form action={action} noValidate className="flex flex-col gap-4">
        <h2 className="text-2xl">Lost your link?</h2>
        <p className="text-[13px] text-muted">
          Enter your order number and the phone number you used. If they match, we&apos;ll re-send
          the link. For your privacy, no order details are shown here.
        </p>
        <Field id="t-order" label="Order number" error={errors.orderNo}>
          <Input
            id="t-order"
            name="orderNo"
            placeholder="e.g. VK-FO-0142"
            autoCapitalize="characters"
            defaultValue={values.orderNo}
            invalid={!!errors.orderNo}
            required
          />
        </Field>
        <Field id="t-phone" label="Phone number" error={errors.phone}>
          <Input
            id="t-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="10-digit mobile"
            defaultValue={values.phone}
            invalid={!!errors.phone}
            required
          />
        </Field>
        {state.status === "error" && !Object.keys(errors).length && (
          <p role="alert" className="text-sm text-danger">
            {state.message}
          </p>
        )}
        <SubmitButton block disabled={pending}>
          {pending ? "Sending…" : "Re-send my tracking link"}
        </SubmitButton>
      </form>
    </Card>
  );
}
