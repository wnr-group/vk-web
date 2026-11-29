"use client";

import clsx from "clsx";

export function QuantityStepper({
  value,
  max,
  onChange,
  label,
  compact = false,
}: {
  value: number;
  max: number;
  onChange: (n: number) => void;
  label: string;
  compact?: boolean;
}) {
  const button = clsx(
    "cursor-pointer border-0 bg-transparent text-espresso disabled:opacity-40",
    compact ? "size-10 text-lg" : "size-11 text-xl",
  );
  return (
    <div
      role="group"
      aria-label={label}
      className="flex items-center rounded-lg border border-input-line bg-white"
    >
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
        className={button}
      >
        −
      </button>
      <span
        aria-live="polite"
        className={clsx("text-center font-semibold", compact ? "min-w-7" : "min-w-9")}
      >
        {value}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className={button}
      >
        +
      </button>
    </div>
  );
}
