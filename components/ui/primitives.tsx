import clsx from "clsx";
import type { ComponentProps } from "react";

export function Container({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={clsx("mx-auto w-full max-w-[1248px] px-4 sm:px-6", className)} {...props} />
  );
}

export function Kicker({
  onDark,
  className,
  ...props
}: ComponentProps<"span"> & { onDark?: boolean }) {
  return (
    <span
      className={clsx(
        "text-xs font-bold tracking-[0.16em] uppercase",
        onDark ? "text-gold-bright" : "text-gold-text",
        className,
      )}
      {...props}
    />
  );
}

export function PhotoPlaceholder({
  dark,
  className,
  children,
  ...props
}: ComponentProps<"div"> & { dark?: boolean }) {
  return (
    <div
      className={clsx(
        "flex items-center justify-center rounded-[10px] p-2 text-center text-[11px] font-bold tracking-[0.12em] uppercase",
        dark ? "bg-[#6e4128] text-on-dark-strong" : "bg-[#d8b98d] text-umber",
        className,
      )}
      style={{
        backgroundImage:
          "repeating-linear-gradient(100deg,rgba(90,52,32,.10) 0 2px,transparent 2px 14px),repeating-linear-gradient(80deg,rgba(255,255,255,.14) 0 1px,transparent 1px 22px)",
      }}
      {...props}
    >
      {children}
    </div>
  );
}

export function Divider({ className, ...props }: ComponentProps<"hr">) {
  return <hr className={clsx("m-0 h-px border-0 bg-line", className)} {...props} />;
}

export function StepDot({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={clsx(
        "flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold",
        className,
      )}
      {...props}
    />
  );
}
