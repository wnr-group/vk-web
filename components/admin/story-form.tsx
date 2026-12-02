"use client";

import { useActionState } from "react";
import { saveStoryAction } from "@/app/admin/(panel)/stories/actions";
import { FormStatus } from "@/components/admin/form-status";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { idle, type FormState } from "@/lib/forms";
import { ImagePicker } from "./content-forms";
import { keepValuesOnSubmit } from "@/lib/keep-values";

export type StoryValues = {
  id: string | null;
  title: string;
  slug: string;
  category: string;
  readMinutes: number;
  excerpt: string;
  body: string;
  coverKey: string | null;
  coverUrl: string | null;
  isPublished: boolean;
};

export function StoryForm({ story }: { story: StoryValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveStoryAction.bind(null, story.id),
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
      <ImagePicker
        id="st-cover"
        name="coverKey"
        folder="stories"
        initial={
          story.coverKey && story.coverUrl ? { key: story.coverKey, url: story.coverUrl } : null
        }
        error={errors.coverKey}
      />
      <Field id="st-title" label="Title" required error={errors.title}>
        <Input id="st-title" name="title" defaultValue={story.title} invalid={!!errors.title} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field
          id="st-slug"
          label="Web address"
          hint="Leave empty to make one from the title"
          error={errors.slug}
        >
          <Input id="st-slug" name="slug" defaultValue={story.slug} invalid={!!errors.slug} />
        </Field>
        <Field id="st-cat" label="Label" hint="e.g. Craft, Guide" required error={errors.category}>
          <Input
            id="st-cat"
            name="category"
            defaultValue={story.category}
            invalid={!!errors.category}
          />
        </Field>
        <Field id="st-min" label="Minutes to read" error={errors.readMinutes}>
          <Input
            id="st-min"
            name="readMinutes"
            inputMode="numeric"
            defaultValue={story.readMinutes}
            invalid={!!errors.readMinutes}
          />
        </Field>
      </div>
      <Field id="st-ex" label="Short summary" required error={errors.excerpt}>
        <Textarea
          id="st-ex"
          name="excerpt"
          rows={2}
          defaultValue={story.excerpt}
          invalid={!!errors.excerpt}
        />
      </Field>
      <Field
        id="st-body"
        label="Story"
        required
        error={errors.body}
        hint="Start a line with “## ” for a heading. Leave a blank line between paragraphs. Start lines with “- ” for a list."
      >
        <Textarea
          id="st-body"
          name="body"
          rows={18}
          defaultValue={story.body}
          invalid={!!errors.body}
          className="font-mono text-sm"
        />
      </Field>
      <Checkbox
        id="st-pub"
        name="isPublished"
        defaultChecked={story.isPublished}
        label="Published — show on the website"
      />
      <FormStatus state={state} />
      <SubmitButton size="sm" className="self-start" disabled={pending}>
        {pending ? "Saving…" : "Save story"}
      </SubmitButton>
    </form>
  );
}
