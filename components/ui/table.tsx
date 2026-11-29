import clsx from "clsx";
import type { ComponentProps } from "react";

export function Table({
  className,
  boxClassName,
  ...props
}: ComponentProps<"table"> & { boxClassName?: string }) {
  return (
    <div
      className={clsx("overflow-x-auto rounded-[10px] border border-line bg-card", boxClassName)}
    >
      <table className={clsx("w-full border-collapse text-sm", className)} {...props} />
    </div>
  );
}

export function Th({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      scope="col"
      className={clsx(
        "border-b border-line bg-sand px-4 py-3 text-left text-xs font-semibold tracking-[0.06em] whitespace-nowrap text-muted uppercase",
        className,
      )}
      {...props}
    />
  );
}

export function Td({ className, ...props }: ComponentProps<"td">) {
  return (
    <td
      className={clsx(
        "border-b border-line-soft px-4 py-3.5 align-middle [tr:last-child_&]:border-b-0",
        className,
      )}
      {...props}
    />
  );
}
