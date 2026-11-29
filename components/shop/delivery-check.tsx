"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { formatRupees } from "@/lib/format";

function deliveryBy(days: string) {
  const numbers = days.match(/\d+/g);
  if (!numbers) return `in ${days}`;
  const date = new Date(Date.now() + Number(numbers[numbers.length - 1]) * 86_400_000);
  return `by ${date.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}`;
}

export function DeliveryCheck({
  fee,
  freeAbove,
  days,
  price,
}: {
  fee: number;
  freeAbove: number | null;
  days: string;
  price: number;
}) {
  const [pin, setPin] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function check() {
    if (!/^[1-9]\d{5}$/.test(pin.trim())) {
      setResult(null);
      setError("Enter a 6-digit PIN code");
      return;
    }
    setError(null);
    const free = freeAbove != null && price >= freeAbove;
    setResult(
      `Delivers to ${pin.trim()} ${deliveryBy(days)} · shipping ${free || fee === 0 ? "free" : formatRupees(fee)}`,
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="pin-check" className="text-[13px] font-semibold">
        Check delivery
      </label>
      <div className="flex max-w-[360px] gap-2">
        <Input
          id="pin-check"
          inputMode="numeric"
          placeholder="PIN code"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), check())}
          invalid={!!error}
        />
        <Button variant="line" onClick={check}>
          Check
        </Button>
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
      {result && (
        <p role="status" className="text-[13px] font-semibold text-success">
          {result}
        </p>
      )}
    </div>
  );
}
