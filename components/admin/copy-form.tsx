"use client";

import { useActionState } from "react";
import { saveCopyAction } from "@/app/admin/(panel)/text/actions";
import { FormStatus } from "@/components/admin/form-status";
import { Field, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import type { CopyGroup } from "@/lib/copy";
import { idle, type FormState } from "@/lib/forms";
import { keepValuesOnSubmit } from "@/lib/keep-values";

export function CopyForm({ group, values }: { group: CopyGroup; values: Record<string, string> }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveCopyAction.bind(null, group.id),
    idle,
  );
  return (
    <form action={action} onSubmit={keepValuesOnSubmit(action)} className="flex flex-col gap-3">
      <div className="grid gap-3 md:grid-cols-2">
        {group.fields.map((f) => {
          const id = `cp-${f.key.replace(/\./g, "-")}`;
          return (
            <Field
              key={f.key}
              id={id}
              label={f.label}
              className={f.long ? "md:col-span-2" : undefined}
            >
              {f.long || values[f.key]?.includes("\n") ? (
                <Textarea id={id} name={f.key} rows={f.long ? 3 : 2} defaultValue={values[f.key]} />
              ) : (
                <Input id={id} name={f.key} defaultValue={values[f.key]} />
              )}
            </Field>
          );
        })}
      </div>
      <FormStatus state={state} />
      <SubmitButton size="sm" className="self-start" disabled={pending}>
        {pending ? "Saving…" : `Save ${group.title.toLowerCase()} text`}
      </SubmitButton>
    </form>
  );
}
