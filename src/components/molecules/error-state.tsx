"use client";

import { CircleAlertIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="bg-card border-destructive/25 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3">
      <Typography
        variant="small"
        as="p"
        role="alert"
        className="flex items-center gap-2 font-normal"
      >
        <CircleAlertIcon aria-hidden="true" className="text-destructive size-4 shrink-0" />
        {message}
      </Typography>
      {onRetry && (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
