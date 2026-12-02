"use client";

import { SubmitButton } from "@/components/ui/submit-button";
import { useActionState } from "react";
import { saveCategoryAction, saveTagAction } from "@/app/admin/(panel)/categories/actions";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { FormStatus } from "@/components/admin/form-status";
import { idle, type FormState } from "@/lib/forms";
import { keepValuesOnSubmit } from "@/lib/keep-values";

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  filterGroups: { name: string; options: string[] }[];
};

export function CategoryForm({
  category,
  onDoneLabel,
}: {
  category: CategoryRow | null;
  onDoneLabel?: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveCategoryAction.bind(null, category?.id ?? null),
    idle,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const groups = (category?.filterGroups ?? [])
    .map((g) => `${g.name}: ${g.options.join(", ")}`)
    .join("\n");
  const prefix = category?.id ?? "new";
  return (
    <form
      action={action}
      onSubmit={category ? keepValuesOnSubmit(action) : undefined}
      noValidate
      className="flex flex-col gap-3"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id={`${prefix}-name`} label="Name" required error={errors.name}>
          <Input
            id={`${prefix}-name`}
            name="name"
            defaultValue={category?.name}
            invalid={!!errors.name}
            required
          />
        </Field>
        <Field
          id={`${prefix}-slug`}
          label="Web address"
          hint="Leave empty to create from the name"
          error={errors.slug}
        >
          <Input
            id={`${prefix}-slug`}
            name="slug"
            defaultValue={category?.slug}
            invalid={!!errors.slug}
          />
        </Field>
      </div>
      <Field
        id={`${prefix}-groups`}
        label="Catalogue filters"
        hint="One group per line — e.g. “Thickness: 12 mm, 18 mm”. Tick the matching values on each product’s edit page."
      >
        <Textarea
          id={`${prefix}-groups`}
          name="filterGroups"
          defaultValue={groups}
          className="min-h-20 font-mono text-[13px]"
        />
      </Field>
      <Checkbox
        id={`${prefix}-active`}
        name="isActive"
        label="Active (shown on the website)"
        defaultChecked={category?.isActive ?? true}
      />
      <FormStatus state={state} />
      <SubmitButton size="sm" className="self-start" disabled={pending}>
        {pending ? "Saving…" : (onDoneLabel ?? (category ? "Save" : "Add category"))}
      </SubmitButton>
    </form>
  );
}

export type TagRow = {
  id: string;
  name: string;
  slug: string;
  tone: ChipTone;
  showOnCard: boolean;
  isActive: boolean;
};

const TONES: ChipTone[] = ["gold", "bad", "ok", "info", "purple", "warn", "mute"];

export function TagForm({ tag }: { tag: TagRow | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveTagAction.bind(null, tag?.id ?? null),
    idle,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const prefix = tag?.id ?? "new-tag";
  return (
    <form
      action={action}
      onSubmit={tag ? keepValuesOnSubmit(action) : undefined}
      noValidate
      className="flex flex-col gap-3"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Field id={`${prefix}-name`} label="Name" required error={errors.name}>
          <Input
            id={`${prefix}-name`}
            name="name"
            defaultValue={tag?.name}
            invalid={!!errors.name}
            required
          />
        </Field>
        <Field
          id={`${prefix}-slug`}
          label="Web address"
          hint="Used in /products?tag=…"
          error={errors.slug}
        >
          <Input
            id={`${prefix}-slug`}
            name="slug"
            defaultValue={tag?.slug}
            invalid={!!errors.slug}
          />
        </Field>
        <Field id={`${prefix}-tone`} label="Colour">
          <Select id={`${prefix}-tone`} name="tone" defaultValue={tag?.tone ?? "gold"}>
            {TONES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="flex flex-wrap gap-x-6">
        <Checkbox
          id={`${prefix}-card`}
          name="showOnCard"
          label="Show as a badge on product photos"
          defaultChecked={tag?.showOnCard ?? true}
        />
        <Checkbox
          id={`${prefix}-active`}
          name="isActive"
          label="Active"
          defaultChecked={tag?.isActive ?? true}
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {TONES.map((t) => (
          <Chip key={t} tone={t}>
            {t}
          </Chip>
        ))}
      </div>
      <FormStatus state={state} />
      <SubmitButton size="sm" className="self-start" disabled={pending}>
        {pending ? "Saving…" : tag ? "Save" : "Add tag"}
      </SubmitButton>
    </form>
  );
}
