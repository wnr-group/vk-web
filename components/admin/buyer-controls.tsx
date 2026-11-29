"use client";

import { useState, useTransition } from "react";
import { setBuyerStatusAction } from "@/app/admin/(panel)/buyers/actions";
import { Button } from "@/components/ui/button";

export function PendingBuyerActions({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (status: string) =>
    start(async () => {
      const result = await setBuyerStatusAction(id, status);
      setError(result.ok ? null : result.message);
    });
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={pending} onClick={() => run("APPROVED")}>
          Approve
        </Button>
        <Button size="sm" variant="line" disabled={pending} onClick={() => run("ON_HOLD")}>
          Put on hold
        </Button>
        <Button size="sm" variant="danger" disabled={pending} onClick={() => run("REJECTED")}>
          Reject
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function BuyerStatusSelect({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-1">
      <select
        aria-label={`Change status for ${name}`}
        disabled={pending}
        value=""
        onChange={(e) => {
          const status = e.target.value;
          if (!status) return;
          start(async () => {
            const result = await setBuyerStatusAction(id, status);
            setError(result.ok ? null : result.message);
          });
        }}
        className="min-h-9 w-auto rounded-lg border border-input-line bg-white px-2.5 text-[13px]"
      >
        <option value="">{pending ? "Saving…" : "Change…"}</option>
        <option value="APPROVED">Approve</option>
        <option value="ON_HOLD">Hold</option>
        <option value="DEACTIVATED">Deactivate</option>
      </select>
      {error && <span className="text-xs text-danger">{error}</span>}
    </div>
  );
}
