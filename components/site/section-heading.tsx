import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowPill } from "@/components/ui/arrow-pill";

/** Short gold underline. Inside a `.rv` section it grows in when the section is revealed. */
export function GoldLine({ center, className }: { center?: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={clsx(
        "gold-line block h-0.5 w-[46px] bg-gold",
        center ? "mx-auto" : "ml-6",
        className,
      )}
    />
  );
}

/** Gold rule with a diamond in the middle; the lines draw outwards when revealed. */
export function GoldDivider({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={clsx("rv rv-divider flex justify-center", className)}>
      <svg width="420" height="24" viewBox="0 0 420 24" className="max-w-full">
        <path className="dl" d="M190 12 H0" stroke="#C9973A" strokeWidth="1.2" fill="none" />
        <path className="dm" d="M210 3 L219 12 L210 21 L201 12 Z" fill="#C9973A" />
        <path className="dr" d="M230 12 H420" stroke="#C9973A" strokeWidth="1.2" fill="none" />
      </svg>
    </div>
  );
}

export function SectionHeading({
  title,
  href,
  linkLabel = "Explore more",
  id,
  center,
}: {
  title: ReactNode;
  href?: string;
  linkLabel?: string;
  id?: string;
  /** Centred title with a plain text link on the right (used for "From the Workshop"). */
  center?: boolean;
}) {
  if (center) {
    return (
      <div className="relative mb-7 flex justify-center">
        <div className="text-center">
          <h2 id={id} className="text-[26px] font-medium sm:text-[32px]">
            {title}
          </h2>
          <GoldLine center className="mt-3" />
        </div>
        {href && (
          // `.nav-underline` sets position: relative, so the wrapper does the positioning.
          <div className="absolute top-1.5 right-0 max-sm:hidden">
            <Link
              href={href}
              className="nav-underline inline-flex items-center px-0.5 py-2 text-[15px] text-bark no-underline hover:text-gold-text"
            >
              {linkLabel}
            </Link>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="mb-[26px] flex items-start justify-between gap-4">
      <div>
        <h2 id={id} className="text-[26px] font-medium sm:text-[32px]">
          {title}
        </h2>
        <GoldLine className="mt-3" />
      </div>
      {href && <ArrowPill href={href}>{linkLabel}</ArrowPill>}
    </div>
  );
}
