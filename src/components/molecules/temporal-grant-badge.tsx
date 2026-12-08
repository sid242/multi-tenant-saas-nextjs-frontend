"use client";

import { useSyncExternalStore } from "react";

import { StatusBadge } from "./status-badge";

const subscribe = (notify: () => void) => {
  const timer = window.setInterval(notify, 60_000);
  return () => window.clearInterval(timer);
};
const snapshot = () => Math.floor(Date.now() / 60_000) * 60_000;
const serverSnapshot = () => null;

export function TemporalGrantBadge({
  validFrom,
  validTo,
}: {
  validFrom?: string | null;
  validTo?: string | null;
}) {
  const now = useSyncExternalStore<number | null>(subscribe, snapshot, serverSnapshot);
  if (now === null)
    return <StatusBadge tone="neutral" label={validTo ? "Temporary grant" : "Ongoing grant"} />;
  const start = validFrom ? Date.parse(validFrom) : null;
  const end = validTo ? Date.parse(validTo) : null;
  if (start !== null && start > now)
    return <StatusBadge tone="info" label={`Starts in ${Math.ceil((start - now) / 3_600_000)}h`} />;
  if (end === null) return <StatusBadge tone="success" label="Ongoing grant" />;
  if (!Number.isFinite(end)) return <StatusBadge tone="neutral" label="Expiry unavailable" />;
  const minutes = Math.ceil((end - now) / 60_000);
  return (
    <StatusBadge
      tone={minutes <= 0 ? "destructive" : minutes <= 1440 ? "warning" : "info"}
      label={
        minutes <= 0
          ? "Expired"
          : minutes < 60
            ? `${minutes}m remaining`
            : minutes < 1440
              ? `${Math.ceil(minutes / 60)}h remaining`
              : `${Math.ceil(minutes / 1440)}d remaining`
      }
    />
  );
}
