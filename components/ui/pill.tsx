import clsx from "clsx";
import Link from "next/link";
import type { ComponentProps } from "react";

export function pillClass(active?: boolean, className?: string) {
  return clsx(
    "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap no-underline transition-colors",
    active
      ? "border-espresso bg-espresso text-cream"
      : "border-pill-line bg-white text-espresso hover:border-wood",
    className,
  );
}

export function PillLink({
  active,
  className,
  ...props
}: ComponentProps<typeof Link> & { active?: boolean }) {
  return (
    <Link
      aria-current={active ? "true" : undefined}
      className={pillClass(active, className)}
      {...props}
    />
  );
}
