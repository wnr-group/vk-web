"use client";

import Image from "next/image";
import { useActionState, useEffect, useState } from "react";
import { subscribeNewsletter } from "@/app/(site)/actions";
import { idle, type FormState } from "@/lib/forms";

const KEY = "vk_newsletter_popup_v1";

function dismissed() {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return true;
  }
}

function remember() {
  try {
    window.localStorage.setItem(KEY, "1");
  } catch (error) {
    void error;
  }
}

export function NewsletterPopup({ imageUrl }: { imageUrl: string | null }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(subscribeNewsletter, idle);

  useEffect(() => {
    if (dismissed()) return;
    const timer = window.setTimeout(() => setOpen(true), 4000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (state.status === "success") remember();
  }, [state.status]);

  if (!open) return null;
  const close = () => {
    remember();
    setOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Join our mailing list"
      className="pop-in fixed bottom-4 left-4 z-50 flex w-[360px] max-w-[calc(100vw-32px)] overflow-hidden rounded-[14px] bg-card shadow-[0_24px_60px_rgba(43,24,16,.28)] sm:bottom-6 sm:left-6 print:hidden"
    >
      {imageUrl && (
        <div className="relative w-[110px] flex-none">
          <Image src={imageUrl} alt="" fill sizes="110px" className="object-cover grayscale-[.6]" />
        </div>
      )}
      <div className="relative flex min-w-0 flex-1 flex-col gap-2 p-[18px]">
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute top-1.5 right-1.5 size-8 cursor-pointer border-0 bg-transparent text-base text-espresso"
        >
          ✕
        </button>
        <strong className="pr-6 font-serif text-lg">Join the Laxmi family</strong>
        <span className="text-sm text-muted">New pieces and festive offers in your inbox.</span>
        {state.status === "success" ? (
          <p role="status" className="text-sm font-semibold text-success">
            {state.message}
          </p>
        ) : (
          <form action={action} className="flex flex-col gap-1">
            <input type="hidden" name="source" value="popup" />
            <div className="flex">
              <input
                name="email"
                type="email"
                required
                aria-label="Email"
                autoComplete="email"
                placeholder="Your email"
                className="min-w-0 flex-1 border border-r-0 border-input-line px-2.5 py-2 text-[13px]"
              />
              <button
                type="submit"
                disabled={pending}
                aria-label="Subscribe"
                className="cursor-pointer border-0 bg-[#4A2A18] px-3 text-white disabled:opacity-60"
              >
                →
              </button>
            </div>
            {state.status === "error" && (
              <span role="alert" className="text-xs text-danger">
                {state.message}
              </span>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
