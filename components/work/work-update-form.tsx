"use client";

import type { WorkStatus } from "@prisma/client";
import clsx from "clsx";
import { useActionState, useState } from "react";
import { saveWorkUpdateAction } from "@/app/work/actions";
import { OrderFileUpload } from "@/components/site/order-file-upload";
import { Field, Textarea } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { SubmitButton } from "@/components/ui/submit-button";
import { idle, type FormState } from "@/lib/forms";
import { WORK_STATUSES, WORK_STATUS_DOT, WORK_STATUS_LABELS } from "@/lib/work";

export function WorkUpdateForm({
  workId,
  status,
  layout,
}: {
  workId: string;
  status: WorkStatus;
  layout: "phone" | "desktop";
}) {
  const [state, action, pending] = useActionState<FormState<{ status: string }>, FormData>(
    saveWorkUpdateAction.bind(null, workId),
    idle,
  );
  const [selected, setSelected] = useState<WorkStatus>(status);
  const [uploading, setUploading] = useState(false);
  const phone = layout === "phone";
  const headingId = `wu-heading-${layout}`;
  const values = state.status === "error" ? (state.values ?? {}) : {};
  const resetKey = state.status === "success" ? state.at : 0;

  const message =
    state.status === "success" ? (
      <p
        role="status"
        className={
          phone
            ? "rounded-[10px] bg-espresso px-3 py-2.5 text-sm text-cream"
            : "text-[13px] font-semibold text-success"
        }
      >
        ✓ Saved as “{state.data?.status}”. {state.message}
      </p>
    ) : state.status === "error" ? (
      <p role="alert" className="text-sm text-danger">
        {state.message}
      </p>
    ) : null;

  return (
    <form action={action} className="flex flex-col gap-3.5">
      <h2
        id={headingId}
        className={clsx("font-sans font-bold", phone ? "text-base" : "text-[17px]")}
      >
        Update work status
      </h2>
      <div
        role="radiogroup"
        aria-labelledby={headingId}
        className={phone ? "flex flex-col gap-2" : "grid grid-cols-3 gap-2"}
      >
        {WORK_STATUSES.map((s) => (
          <label
            key={s}
            className={clsx(
              "flex cursor-pointer items-center gap-3 border-2 font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-gold",
              phone
                ? "min-h-14 rounded-xl px-4 text-base"
                : "min-h-[52px] justify-center rounded-[10px] px-2 text-sm",
              selected === s ? "border-gold bg-highlight" : "border-opt-line bg-white",
            )}
          >
            <input
              type="radio"
              name="status"
              value={s}
              checked={selected === s}
              onChange={() => setSelected(s)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={clsx(
                "shrink-0 rounded-full",
                phone ? "size-3.5" : "size-3",
                WORK_STATUS_DOT[s],
              )}
            />
            {WORK_STATUS_LABELS[s]}
            {phone && selected === s && <Icon name="check" className="ml-auto text-gold-text" />}
          </label>
        ))}
      </div>
      <Field id={`wu-note-${layout}`} label="Progress note">
        <Textarea
          key={resetKey}
          id={`wu-note-${layout}`}
          name="note"
          defaultValue={values.note}
          className={clsx("min-h-24", phone && "text-base")}
          placeholder={
            phone
              ? "e.g. Frame fixed, hinges done. Final check tomorrow."
              : "What did you finish? Anything blocking you?"
          }
        />
      </Field>
      <OrderFileUpload
        variant="photo"
        inputId={`wu-photo-${layout}`}
        label={phone ? "Add a photo (optional)" : "Attach a photo"}
        maxFiles={3}
        onBusyChange={setUploading}
        resetKey={resetKey}
      />

      {phone ? (
        <div className="fixed inset-x-0 bottom-0 z-30 flex flex-col gap-2.5 border-t border-line bg-card px-4 pt-3 pb-5">
          {message}
          <SubmitButton block disabled={pending || uploading} className="min-h-[52px] text-[17px]">
            {pending ? "Saving…" : uploading ? "Uploading photo…" : "Save update"}
          </SubmitButton>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton disabled={pending || uploading}>
            {pending ? "Saving…" : uploading ? "Uploading photo…" : "Save update"}
          </SubmitButton>
          {message}
        </div>
      )}
    </form>
  );
}
