"use client";

import { useEffect } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { reportError } from "@/lib/monitoring";

/** Renders the app error component. */
export default function AppError({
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
    <Alert variant="destructive">
      <AlertTitle>We couldn&apos;t load this page</AlertTitle>
      <AlertDescription>
        <Typography variant="p" className="text-sm leading-normal">
          Please try again. If it keeps happening, contact support
          {error.digest ? ` with reference ${error.digest}` : ""}.
        </Typography>
        <Button size="sm" variant="outline" onClick={reset}>
          Try again
        </Button>
      </AlertDescription>
    </Alert>
  );
}
