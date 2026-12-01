import clsx from "clsx";
import Link from "next/link";
import type { ComponentProps } from "react";

const tones = {
  gold: "border-wood bg-wood text-cream text-sm font-medium py-2 pr-2 pl-[18px]",
  light: "border-wood/30 bg-transparent text-wood text-[13px] py-1.5 pr-1.5 pl-4",
} as const;

export function ArrowPill({
  tone = "light",
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & { tone?: keyof typeof tones }) {
  return (
    <Link
      className={clsx(
        "pill-sweep inline-flex shrink-0 items-center gap-2.5 rounded-full border no-underline transition-[color,gap,box-shadow] duration-300",
        "hover:gap-3.5 hover:text-cream hover:shadow-[0_10px_24px_rgba(73,53,38,.2)]",
        "[&:hover>span]:translate-x-0.5 [&:hover>span]:bg-gold [&:hover>span]:text-espresso",
        tones[tone],
        className,
      )}
      {...props}
    >
      {children}
      <span
        aria-hidden="true"
        className="inline-flex size-[22px] items-center justify-center rounded-full bg-bark text-xs text-cream transition-[transform,background-color,color] duration-300"
      >
        →
      </span>
    </Link>
  );
}
