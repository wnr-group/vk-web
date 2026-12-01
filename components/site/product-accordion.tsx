"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import type { SpecRow } from "@/lib/catalog";

/** Description (open by default) and Shipping & care panels from the product page design. */
export function ProductAccordion({
  description,
  specs,
}: {
  description: string;
  specs: SpecRow[];
}) {
  const paragraphs = description.split(/\n{2,}/).filter(Boolean);
  return (
    <div>
      {(paragraphs.length > 0 || specs.length > 0) && (
        <Panel title="Description" defaultOpen>
          {paragraphs.map((p, i) => (
            <p key={i} className="mb-3 text-[15px] leading-[1.75] text-smoke">
              {p}
            </p>
          ))}
          {specs.length > 0 && (
            <>
              <p className="mt-4 mb-1.5 text-xs font-semibold tracking-[.12em] text-wood uppercase">
                Specification
              </p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px] text-smoke">
                {specs.map((s) => (
                  <div key={s.k} className="contents">
                    <dt className="text-muted">{s.k}</dt>
                    <dd className="m-0">{s.v}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </Panel>
      )}
      <Panel title="Shipping & care">
        <p className="mb-3 text-[15px] leading-[1.75] text-smoke">
          Every piece is wrapped, crated and shipped with a tracking reference. Ready pieces
          dispatch in 3–5 working days; you can follow your order on the tracking page.
        </p>
        <p className="mb-3 text-[15px] leading-[1.75] text-smoke">
          Dust with a soft dry cloth. Keep away from direct sunlight and moisture. A light coat of
          wax once a year keeps the polish rich.
        </p>
      </Panel>
      <div className="border-y border-line py-[18px] text-sm text-muted">
        Need a different size or finish?{" "}
        <Link href="/custom-made/free-order" className="font-semibold text-gold-text no-underline">
          Request a custom carving →
        </Link>
      </div>
    </div>
  );
}

function Panel({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-t border-line">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent py-[18px] text-[13px] font-medium tracking-[.2em] text-wood uppercase"
      >
        {title}
        <Icon
          name="chevronDown"
          size="s"
          className={`transition-transform duration-400 ${open ? "rotate-180" : ""}`}
        />
      </button>
      <div
        className="grid transition-[grid-template-rows] duration-[450ms] ease-[cubic-bezier(.22,1,.36,1)]"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden" inert={!open}>
          <div className="pb-3.5">{children}</div>
        </div>
      </div>
    </div>
  );
}
