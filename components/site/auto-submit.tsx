"use client";

import { useRouter } from "next/navigation";
import type { ComponentProps, FormEvent, ReactNode } from "react";

const DEFAULTS: Record<string, string> = { sort: "featured" };

export function AutoSubmitForm({
  id,
  action,
  className,
  children,
  label,
}: {
  id: string;
  action: string;
  className?: string;
  children: ReactNode;
  label: string;
}) {
  const router = useRouter();

  const navigate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (typeof value === "string" && value.trim() && DEFAULTS[key] !== value)
        params.append(key, value.trim());
    }
    const query = params.toString();
    router.push(query ? `${action}?${query}` : action, { scroll: false });
  };

  return (
    <form
      id={id}
      action={action}
      aria-label={label}
      className={className}
      onSubmit={navigate}
      onChange={(e) => {
        if (e.target instanceof HTMLInputElement && e.target.type === "search") return;
        e.currentTarget.requestSubmit();
      }}
    >
      {children}
    </form>
  );
}

export function AutoSubmitSelect(props: ComponentProps<"select">) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
