"use client";

import { useState, useTransition } from "react";
import { resendNotificationAction } from "@/app/admin/(panel)/notifications/actions";
import { Button } from "@/components/ui/button";

export function ResendButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        size="sm"
        variant="line"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const result = await resendNotificationAction(id);
            setMessage(result.ok ? "Sent again" : result.message);
          })
        }
      >
        {pending ? "Sending…" : "Re-send"}
      </Button>
      {message && (
        <span role="status" className="text-xs text-muted">
          {message}
        </span>
      )}
    </div>
  );
}
