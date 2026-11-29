import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

export function PageHeader({
  title,
  subtitle,
  actions,
  back,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <header
      className={clsx(
        "flex flex-col gap-2.5 border-b border-line bg-card px-4 pt-4 sm:px-7",
        !children && "pb-4",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          {back && (
            <Link href={back.href} className="text-[13px] font-semibold text-gold-text">
              ← {back.label}
            </Link>
          )}
          <h1 className="text-[26px] leading-tight">{title}</h1>
          {subtitle && <p className="text-[13px] text-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
      </div>
      {children}
    </header>
  );
}

export function PageBody({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={clsx("flex flex-col gap-6 p-4 sm:px-7 sm:py-6", className)}>{children}</div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-2 p-10 text-center">
      <span className="font-serif text-lg font-semibold">{title}</span>
      {children && <div className="text-sm text-muted">{children}</div>}
    </Card>
  );
}

export function Pagination({
  page,
  pageCount,
  href,
}: {
  page: number;
  pageCount: number;
  href: (page: number) => string;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 && (
        <Link
          href={href(page - 1)}
          className="inline-flex min-h-9 items-center rounded-full border border-pill-line bg-white px-3.5 text-sm no-underline"
        >
          ‹ Prev
        </Link>
      )}
      <span className="px-2 text-sm text-muted">
        Page {page} of {pageCount}
      </span>
      {page < pageCount && (
        <Link
          href={href(page + 1)}
          className="inline-flex min-h-9 items-center rounded-full border border-pill-line bg-white px-3.5 text-sm no-underline"
        >
          Next ›
        </Link>
      )}
    </nav>
  );
}
