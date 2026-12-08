"use client";

import { LogOutIcon, VenetianMaskIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

import { useStopImpersonation } from "../queries";

interface ImpersonationBannerProps {
  userName?: string;
}

/** Renders the impersonation banner component. */
export function ImpersonationBanner({ userName }: ImpersonationBannerProps) {
  const stopMutation = useStopImpersonation();

  return (
    <aside
      aria-label="Impersonation mode notification"
      className="border-warning/30 bg-warning/15 text-warning dark:text-warning border-b px-4 py-2"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 sm:flex-row">
        <div className="flex items-center gap-2.5 text-xs font-medium">
          <div className="bg-warning/20 text-warning dark:text-warning flex size-6 shrink-0 items-center justify-center rounded-full">
            <VenetianMaskIcon className="size-3.5" />
          </div>
          <span>
            Impersonation Session Active: Viewing platform as{" "}
            <strong className="text-foreground font-semibold">{userName ?? "User"}</strong>. All
            actions are dual-audited.
          </span>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() => stopMutation.mutate()}
          disabled={stopMutation.isPending}
          className="bg-background/80 border-warning/40 hover:bg-warning/20 h-7 shrink-0 gap-1.5 text-xs font-semibold"
        >
          <LogOutIcon className="size-3" />
          {stopMutation.isPending ? "Exiting…" : "Exit Impersonation"}
        </Button>
      </div>
    </aside>
  );
}
