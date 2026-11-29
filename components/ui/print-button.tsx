"use client";

import { Button } from "./button";
import { Icon } from "./icons";

export function PrintButton({ label }: { label: string }) {
  return (
    <Button variant="line" size="sm" onClick={() => window.print()} className="print:hidden">
      <Icon name="printer" size="s" />
      {label}
    </Button>
  );
}
