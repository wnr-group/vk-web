"use client";

import { useState } from "react";
import { Button, type ButtonVariant } from "@/components/ui/button";

export function CopyButton({
  value,
  label = "Copy link",
  variant = "line",
  size = "md",
  className,
}: {
  value: string;
  label?: string;
  variant?: ButtonVariant;
  size?: "sm" | "md";
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const input = document.createElement("textarea");
      input.value = value;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <Button variant={variant} size={size} onClick={copy} className={className} aria-live="polite">
      {copied ? "Copied ✓" : label}
    </Button>
  );
}
