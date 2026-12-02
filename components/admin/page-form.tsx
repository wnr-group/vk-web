"use client";

import { useActionState } from "react";
import { savePageAction } from "@/app/admin/(panel)/pages/actions";
import { FormStatus } from "@/components/admin/form-status";
import { Field, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { idle, type FormState } from "@/lib/forms";
import type { LegalSlug } from "@/lib/shop";
import { keepValuesOnSubmit } from "@/lib/keep-values";

export function PageForm({
  slug,
  values,
}: {
  slug: LegalSlug;
  values: { title: string; body: string };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    savePageAction.bind(null, slug),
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
      <Field id="pg-title" label="Title" required error={errors.title}>
        <Input id="pg-title" name="title" defaultValue={values.title} invalid={!!errors.title} />
      </Field>
      <Field
        id="pg-body"
        label="Page text"
        required
        error={errors.body}
        hint="Start a line with “## ” for a heading. Leave a blank line between paragraphs. Start lines with “- ” for a list."
      >
        <Textarea
          id="pg-body"
          name="body"
          rows={24}
          defaultValue={values.body}
          invalid={!!errors.body}
          aria-describedby={errors.body ? "pg-body-error" : "pg-body-hint"}
          className="font-mono text-sm"
        />
      </Field>
      <FormStatus state={state} />
      <SubmitButton size="sm" className="self-start" disabled={pending}>
        {pending ? "Saving…" : "Save page"}
      </SubmitButton>
    </form>
  );
}
