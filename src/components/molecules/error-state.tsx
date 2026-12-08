"use client";

import { CircleAlertIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="bg-card border-destructive/25 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3">
      <p role="alert" className="flex items-center gap-2 text-sm">
        <CircleAlertIcon aria-hidden="true" className="text-destructive size-4 shrink-0" />
        {message}
      </p>
      {onRetry && (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
