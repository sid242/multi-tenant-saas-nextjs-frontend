"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { reportError } from "@/lib/monitoring";

/** Renders the error component. */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error, { digest: error.digest });
  }, [error]);

  return (
    <main id="main" className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="grid gap-4">
        <Typography variant="h1" className="text-2xl font-semibold tracking-tight lg:text-2xl">
          Something went wrong
        </Typography>
        <Typography variant="muted" className="text-base">
          An unexpected error occurred. You can try again.
        </Typography>
        {error.digest ? <Typography variant="help">Reference: {error.digest}</Typography> : null}
        <div>
          <Button onClick={reset}>Try again</Button>
        </div>
      </div>
    </main>
  );
}
