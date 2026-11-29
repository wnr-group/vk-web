import clsx from "clsx";
import Link from "next/link";
import type { ComponentProps } from "react";

export type ButtonVariant = "gold" | "dark" | "line" | "onDark" | "whatsapp" | "danger" | "text";
export type ButtonSize = "sm" | "md";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border font-semibold leading-tight no-underline transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  gold: "border-gold bg-gold text-espresso hover:bg-gold-hover hover:border-gold-hover",
  dark: "border-wood bg-wood text-cream hover:bg-espresso hover:border-espresso hover:text-white",
  line: "border-line-strong bg-white text-espresso hover:border-wood",
  onDark: "border-gold bg-transparent text-on-dark-strong hover:bg-white/5 hover:text-white",
  whatsapp:
    "border-whatsapp bg-whatsapp text-white hover:bg-whatsapp-hover hover:border-whatsapp-hover",
  danger: "border-danger-line bg-white text-danger hover:border-danger",
  text: "border-transparent bg-transparent !px-1 text-gold-text hover:text-wood",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3.5 text-sm",
  md: "min-h-11 px-5 text-[15px]",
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
