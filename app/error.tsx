"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-[560px] flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-4xl">Something went wrong.</h1>
      <p className="text-muted">
        Please try again. If it keeps happening, call or WhatsApp us and we will help.
        {error.digest ? ` (Ref. ${error.digest})` : ""}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={reset}>Try again</Button>
        <ButtonLink href="/" variant="line">
          Go to the home page
        </ButtonLink>
      </div>
    </div>
  );
}
