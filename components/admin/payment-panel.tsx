"use client";

import { useActionState, useState } from "react";
import { markRefundedAction } from "@/app/admin/(panel)/orders/actions";
import { FormStatus } from "@/components/admin/form-status";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { idle, type FormState } from "@/lib/forms";

export function RefundForm({ orderId, orderNo }: { orderId: string; orderNo: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(
    markRefundedAction.bind(null, orderId, orderNo),
    idle,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  if (!open)
    return (
      <Button variant="danger" size="sm" className="self-start" onClick={() => setOpen(true)}>
        Mark refunded
      </Button>
    );
  return (
    <form action={action} className="flex flex-col gap-2.5">
      <Field
        id="rf-note"
        label="Refund note"
        required
        error={errors.note}
        hint="Refund the money in the Razorpay dashboard first, then record it here."
      >
        <Textarea id="rf-note" name="note" rows={2} invalid={!!errors.note} />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton variant="danger" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Confirm refund"}
        </SubmitButton>
        <Button variant="line" size="sm" onClick={() => setOpen(false)}>
          Keep as paid
        </Button>
      </div>
      <FormStatus state={state} />
    </form>
  );
}
