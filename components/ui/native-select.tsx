"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";

function pinSelection(select: HTMLSelectElement | null) {
  if (!select) return;
  for (const option of Array.from(select.options)) option.defaultSelected = option.selected;
}

export function NativeSelect({ onChange, ...props }: ComponentProps<"select">) {
  const ref = useRef<HTMLSelectElement>(null);
  useLayoutEffect(() => pinSelection(ref.current));
  return (
    <select
      ref={ref}
      onChange={(event) => {
        pinSelection(event.currentTarget);
        onChange?.(event);
      }}
      {...props}
    />
  );
}
