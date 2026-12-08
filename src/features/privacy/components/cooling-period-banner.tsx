"use client";

import { useEffect, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { formatDateTime } from "@/lib/format";

export function CoolingPeriodBanner({ deadline }: { deadline: string }) {
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    const update = () =>
      setRemaining(Math.max(0, Math.ceil((Date.parse(deadline) - Date.now()) / 60000)));
    update();
    const timer = setInterval(update, 60000);
    return () => clearInterval(timer);
  }, [deadline]);
  if (!Number.isFinite(Date.parse(deadline))) return null;
  return (
    <Alert className="border-warning/30 bg-warning/10 text-foreground">
      <AlertTitle>Deletion cooling period</AlertTitle>
      <AlertDescription>
        {remaining === null
          ? "Scheduled for "
          : remaining > 0
            ? `${Math.floor(remaining / 1440)} days, ${Math.floor((remaining % 1440) / 60)} hours and ${remaining % 60} minutes remaining. Scheduled for `
            : "The cooling period has ended. Scheduled for "}
        <time dateTime={deadline}>{formatDateTime(deadline)}</time>.
      </AlertDescription>
    </Alert>
  );
}
