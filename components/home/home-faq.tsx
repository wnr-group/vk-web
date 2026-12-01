"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icons";

/** Smooth-height accordion: one answer open at a time, chevron turns as it opens. */
export function HomeFaq({ items }: { items: { id: string; question: string; answer: string }[] }) {
  const [open, setOpen] = useState(0);
  return (
    <div>
      {items.map((f, i) => {
        const on = i === open;
        return (
          <div key={f.id} className="border-t border-wood/16">
            <h3 className="m-0 font-sans text-[15.5px] tracking-normal">
              <button
                type="button"
                aria-expanded={on}
                aria-controls={`faq-${f.id}`}
                onClick={() => setOpen(on ? -1 : i)}
                className="flex w-full cursor-pointer items-center justify-between gap-4 border-0 bg-transparent py-[22px] text-left text-wood"
              >
                {f.question}
                <Icon
                  name="chevronDown"
                  size="s"
                  className={`text-gold-text transition-transform duration-[450ms] ease-[cubic-bezier(.22,1,.36,1)] ${on ? "rotate-180" : ""}`}
                />
              </button>
            </h3>
            <div
              id={`faq-${f.id}`}
              className="grid transition-[grid-template-rows] duration-[450ms] ease-[cubic-bezier(.22,1,.36,1)]"
              style={{ gridTemplateRows: on ? "1fr" : "0fr" }}
            >
              <div className="overflow-hidden" inert={!on}>
                <p className="max-w-[560px] pb-[22px] text-[14.5px] leading-[1.7] text-muted">
                  {f.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
