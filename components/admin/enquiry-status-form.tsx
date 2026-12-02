"use client";

import { SubmitButton } from "@/components/ui/submit-button";
import type { EnquiryStatus } from "@prisma/client";
import { useActionState } from "react";
import { saveEnquiry } from "@/app/admin/(panel)/enquiries/actions";
import { Card } from "@/components/ui/card";
import { Field, Textarea } from "@/components/ui/field";
import { OptionCard } from "@/components/ui/option-card";
import { idle, type FormState } from "@/lib/forms";
import { ENQUIRY_STATUS_LABELS } from "@/lib/validation/enquiry";
import { keepValuesOnSubmit } from "@/lib/keep-values";

const HINTS: Record<EnquiryStatus, string> = {
  NEW: "Not answered yet",
  REPLIED: "We have replied by phone, WhatsApp or email",
  CLOSED: "Nothing more to do",
};

export function EnquiryStatusForm({
  id,
  refNo,
  status,
  adminNote,
}: {
  id: string;
  refNo: string;
  status: EnquiryStatus;
  adminNote: string | null;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveEnquiry.bind(null, id, refNo),
    idle,
  );
  return (
    <Card className="p-5">
      <form action={action} onSubmit={keepValuesOnSubmit(action)} className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2.5">
          <legend className="mb-1.5 text-[15px] font-bold">Status</legend>
          {(Object.keys(ENQUIRY_STATUS_LABELS) as EnquiryStatus[]).map((s) => (
            <OptionCard
              key={s}
              name="status"
              value={s}
              defaultChecked={status === s}
              title={ENQUIRY_STATUS_LABELS[s]}
              description={HINTS[s]}
              className="p-3"
            />
          ))}
        </fieldset>
        <Field id="en-note" label="Internal note" hint="Only VK staff can see this.">
          <Textarea
            id="en-note"
            name="adminNote"
            defaultValue={adminNote ?? ""}
            placeholder="e.g. Called back, sending photos of 30 in width"
            aria-describedby="en-note-hint"
          />
        </Field>
        {state.status === "error" && (
          <p role="alert" className="text-sm text-danger">
            {state.message}
          </p>
        )}
        {state.status === "success" && (
          <p role="status" className="text-sm text-success">
            ✓ {state.message}
          </p>
        )}
        <SubmitButton disabled={pending}>{pending ? "Saving…" : "Save"}</SubmitButton>
      </form>
    </Card>
  );
}
