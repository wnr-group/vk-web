import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";

export function OptionCard({
  title,
  description,
  aside,
  type = "radio",
  className,
  ...input
}: Omit<ComponentProps<"input">, "type" | "title"> & {
  title: ReactNode;
  description?: ReactNode;
  aside?: ReactNode;
  type?: "radio" | "checkbox";
}) {
  return (
    <label
      className={clsx(
        "flex w-full cursor-pointer items-start gap-3.5 rounded-[10px] border-[1.5px] border-opt-line bg-white p-4 text-left transition-colors",
        "has-checked:border-gold has-checked:bg-highlight has-checked:shadow-[0_0_0_3px_rgba(201,151,58,.18)]",
        "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold",
        className,
      )}
    >
      <input type={type} className="peer sr-only" {...input} />
      <span
        aria-hidden="true"
        className={clsx(
          "mt-px flex size-5 shrink-0 items-center justify-center border-2 border-line-strong",
          type === "radio" ? "rounded-full" : "rounded",
          "peer-checked:border-gold-text after:hidden peer-checked:after:block peer-checked:after:size-2.5 peer-checked:after:bg-gold-text",
          type === "radio" ? "after:rounded-full" : "after:rounded-sm",
        )}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-semibold">{title}</span>
        {description && <span className="text-sm leading-normal text-muted">{description}</span>}
      </span>
      {aside && <span className="shrink-0 text-sm font-semibold">{aside}</span>}
    </label>
  );
}
