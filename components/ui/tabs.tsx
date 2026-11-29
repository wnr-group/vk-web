import clsx from "clsx";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function Tabs({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <nav
      aria-label={label}
      className={clsx("flex overflow-x-auto border-b border-line", className)}
    >
      {children}
    </nav>
  );
}

export function TabLink({
  active,
  count,
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & { active?: boolean; count?: number }) {
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={clsx(
        "mr-5 inline-flex shrink-0 items-center gap-2 border-b-2 px-1 py-3 text-sm font-semibold no-underline",
        active ? "border-gold text-espresso" : "border-transparent text-muted hover:text-espresso",
        className,
      )}
      {...props}
    >
      {children}
      {count !== undefined && " "}
      {count !== undefined && (
        <span className="rounded-full bg-chip-mute px-2 py-0.5 text-xs text-chip-mute-fg">
          {count}
        </span>
      )}
    </Link>
  );
}
