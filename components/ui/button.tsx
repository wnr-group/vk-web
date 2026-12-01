import clsx from "clsx";
import Link from "next/link";
import type { ComponentProps } from "react";

export type ButtonVariant = "gold" | "dark" | "line" | "onDark" | "whatsapp" | "danger" | "text";
export type ButtonSize = "sm" | "md";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border font-medium leading-tight no-underline cursor-pointer transition-[background-color,color,border-color,transform,box-shadow] duration-300 hover:-translate-y-px disabled:pointer-events-none disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  gold: "border-wood bg-wood text-cream hover:bg-espresso hover:border-espresso hover:text-cream hover:shadow-[0_10px_24px_rgba(73,53,38,.25)]",
  dark: "border-wood bg-wood text-cream hover:bg-espresso hover:border-espresso hover:text-white",
  line: "border-wood/30 bg-transparent text-wood hover:bg-wood hover:border-wood hover:text-cream",
  onDark:
    "border-cream/60 bg-[rgba(58,38,24,.5)] text-cream hover:bg-cream hover:border-cream hover:text-espresso",
  whatsapp:
    "border-whatsapp bg-whatsapp text-white hover:bg-whatsapp-hover hover:border-whatsapp-hover",
  danger: "border-danger-line bg-white text-danger hover:border-danger",
  text: "border-transparent bg-transparent !px-1 text-gold-text hover:text-wood hover:translate-y-0",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3.5 text-sm",
  md: "min-h-11 px-6 text-sm",
};

type StyleProps = { variant?: ButtonVariant; size?: ButtonSize; block?: boolean };

export function buttonClass(
  { variant = "gold", size = "md", block }: StyleProps = {},
  className?: string,
) {
  return clsx(base, variants[variant], sizes[size], block && "w-full", className);
}

export function Button({
  variant,
  size,
  block,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & StyleProps) {
  return (
    <button type={type} className={buttonClass({ variant, size, block }, className)} {...props} />
  );
}

export function ButtonLink({
  variant,
  size,
  block,
  className,
  ...props
}: ComponentProps<typeof Link> & StyleProps) {
  return <Link className={buttonClass({ variant, size, block }, className)} {...props} />;
}
