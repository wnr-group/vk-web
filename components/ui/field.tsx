import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";
import { NativeSelect } from "./native-select";

const control =
  "block w-full min-h-11 rounded-lg border bg-white px-3 py-2.5 text-[15px] text-espresso outline-none transition-colors focus-visible:border-gold";

export function Label({
  className,
  required,
  children,
  ...props
}: ComponentProps<"label"> & { required?: boolean }) {
  return (
    <label
      className={clsx("mb-1.5 block text-[13px] font-semibold text-espresso", className)}
      {...props}
    >
      {children}
      {required && (
        <span className="text-required" aria-hidden="true">
          {" "}
          *
        </span>
      )}
    </label>
  );
}

export function Input({
  className,
  invalid,
  ...props
}: ComponentProps<"input"> & { invalid?: boolean }) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={clsx(control, invalid ? "border-required" : "border-input-line", className)}
      {...props}
    />
  );
}

export function Select({
  className,
  invalid,
  ...props
}: ComponentProps<"select"> & { invalid?: boolean }) {
  return (
    <NativeSelect
      aria-invalid={invalid || undefined}
      className={clsx(
        control,
        "appearance-auto",
        invalid ? "border-required" : "border-input-line",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  invalid,
  ...props
}: ComponentProps<"textarea"> & { invalid?: boolean }) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={clsx(
        control,
        "min-h-[110px] resize-y leading-normal",
        invalid ? "border-required" : "border-input-line",
        className,
      )}
      {...props}
    />
  );
}

export function Hint({ className, ...props }: ComponentProps<"p">) {
  return <p className={clsx("mt-1.5 text-xs leading-normal text-muted", className)} {...props} />;
}

export function FieldError({ className, ...props }: ComponentProps<"p">) {
  return <p role="alert" className={clsx("mt-1.5 text-xs text-danger", className)} {...props} />;
}

export function Field({
  id,
  label,
  required,
  hint,
  error,
  className,
  children,
}: {
  id: string;
  label: ReactNode;
  required?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      {children}
      {error ? (
        <FieldError id={`${id}-error`}>{error}</FieldError>
      ) : hint ? (
        <Hint id={`${id}-hint`}>{hint}</Hint>
      ) : null}
    </div>
  );
}

export function Checkbox({
  label,
  className,
  id,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { label: ReactNode }) {
  return (
    <label
      htmlFor={id}
      className={clsx("flex min-h-11 cursor-pointer items-center gap-3 text-sm", className)}
    >
      <input id={id} type="checkbox" className="size-5 shrink-0 accent-gold-text" {...props} />
      <span>{label}</span>
    </label>
  );
}
