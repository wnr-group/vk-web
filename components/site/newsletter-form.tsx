"use client";

import { useActionState } from "react";
import { subscribeNewsletter } from "@/app/(site)/actions";
import { useHydrated } from "@/components/ui/submit-button";
import { idle, type FormState } from "@/lib/forms";

export function NewsletterForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(subscribeNewsletter, idle);
  const hydrated = useHydrated();
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="source" value="footer" />
      <div className="flex max-w-[320px] border border-muted focus-within:border-gold">
        <label htmlFor="newsletter-email" className="sr-only">
          Email
        </label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Enter your email"
          className="min-h-11 min-w-0 flex-1 border-0 bg-transparent px-3 text-sm text-cream outline-none placeholder:text-on-dark-subtle"
        />
        <button
          type="submit"
          disabled={pending || !hydrated}
          aria-label="Subscribe"
          className="w-12 cursor-pointer border-0 bg-gold text-espresso transition-colors hover:bg-gold-hover disabled:opacity-60"
        >
          →
        </button>
      </div>
      <p
        aria-live="polite"
        className={state.status === "error" ? "text-xs text-[#F6B8A8]" : "text-xs text-gold-light"}
      >
        {state.status === "success" ? state.message : state.status === "error" ? state.message : ""}
      </p>
    </form>
  );
}
