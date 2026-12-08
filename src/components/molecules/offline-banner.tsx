"use client";

import { useState, useSyncExternalStore } from "react";
import { CheckCircle2Icon, GaugeIcon, WifiOffIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useNetworkStatus } from "@/lib/hooks";

const emptySubscribe = () => () => {};

/** Renders the offline banner component. */
export function OfflineBanner() {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const {
    isOnline,
    isBackOnline,
    isSlowConnection,
    effectiveType,
    checkConnection,
    dismissBackOnline,
  } = useNetworkStatus();

  const [checking, setChecking] = useState<boolean>(false);
  const [slowDismissed, setSlowDismissed] = useState<boolean>(false);

  if (!isMounted) return null;

  const handleRetry = async () => {
    setChecking(true);
    await checkConnection();
    setChecking(false);
  };

  // 1. Offline Banner (Highest priority)
  if (!isOnline) {
    return (
      <div
        role="alert"
        aria-live="assertive"
        className="border-warning/30 bg-warning/15 text-warning-foreground dark:text-warning flex items-center justify-between border-b px-4 py-2 text-xs font-medium transition-all"
      >
        <div className="flex items-center gap-2">
          <WifiOffIcon className="text-warning size-4 shrink-0 animate-pulse" />
          <span>
            You are currently offline. Actions and changes will automatically sync once your
            connection is restored.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleRetry()}
            disabled={checking}
            className="border-warning/40 hover:bg-warning/20 text-warning-foreground h-7 gap-1.5 px-2.5 text-xs font-medium"
          >
            {checking ? <Spinner className="size-3" /> : null}
            <span>{checking ? "Checking…" : "Retry"}</span>
          </Button>
        </div>
      </div>
    );
  }

  // 2. Back Online Banner (Temporary notification)
  if (isBackOnline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="animate-in fade-in slide-in-from-top-1 border-success/30 bg-success/15 text-success dark:text-success flex items-center justify-between border-b px-4 py-2 text-xs font-medium duration-200"
      >
        <div className="flex items-center gap-2">
          <CheckCircle2Icon className="text-success dark:text-success size-4 shrink-0" />
          <span>Back online — Connection to the server has been restored.</span>
        </div>
        <button
          type="button"
          onClick={dismissBackOnline}
          aria-label="Dismiss banner"
          className="text-success hover:bg-success/20 dark:text-success rounded p-1"
        >
          <XIcon className="size-3.5" />
        </button>
      </div>
    );
  }

  // 3. Low Connectivity Warning
  if (isSlowConnection && !slowDismissed) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="border-info/30 bg-info/10 text-info dark:text-info flex items-center justify-between border-b px-4 py-1.5 text-xs font-medium transition-all"
      >
        <div className="flex items-center gap-2">
          <GaugeIcon className="text-info dark:text-info size-3.5 shrink-0" />
          <span>
            Slow connection detected ({effectiveType.toUpperCase()}) — server responses and uploads
            might take longer than usual.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setSlowDismissed(true)}
          aria-label="Dismiss slow network warning"
          className="text-info hover:bg-info/20 dark:text-info rounded p-1"
        >
          <XIcon className="size-3.5" />
        </button>
      </div>
    );
  }

  return null;
}
