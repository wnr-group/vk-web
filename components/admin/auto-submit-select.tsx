"use client";

import type { ReactNode } from "react";
import { Select } from "@/components/ui/field";

export function AutoSubmitSelect({
  name,
  label,
  defaultValue,
  children,
}: {
  name: string;
  label: string;
  defaultValue: string;
  children: ReactNode;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">{label}</span>
      <Select
        name={name}
        defaultValue={defaultValue}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="min-h-10 w-auto"
      >
        {children}
      </Select>
    </label>
  );
}
