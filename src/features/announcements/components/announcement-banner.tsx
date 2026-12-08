"use client";

import Link from "next/link";
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ExternalLinkIcon,
  InfoIcon,
  SparklesIcon,
  XIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useActiveTenant, useTenantContext } from "@/features/tenants";
import { cn } from "@/lib/utils";

import { useActiveAnnouncements, useDismissAnnouncement } from "../queries";
import type { Announcement, AnnouncementSeverity } from "../types";

function getSeverityConfig(severity: AnnouncementSeverity) {
  switch (severity) {
    case "INCIDENT":
      return {
        icon: AlertCircleIcon,
        containerClass:
          "border-destructive/30 bg-destructive/10 text-destructive dark:text-destructive",
        iconClass: "text-destructive dark:text-destructive",
        badge: "Incident",
      };
    case "MAINTENANCE":
      return {
        icon: AlertTriangleIcon,
        containerClass: "border-warning/30 bg-warning/10 text-warning dark:text-warning",
        iconClass: "text-warning dark:text-warning",
        badge: "Maintenance",
      };
    case "FEATURE":
      return {
        icon: SparklesIcon,
        containerClass: "border-info/30 bg-info/10 text-info dark:text-info",
        iconClass: "text-info dark:text-info",
        badge: "New Feature",
      };
    case "INFO":
    default:
      return {
        icon: InfoIcon,
        containerClass: "border-info/30 bg-info/10 text-info dark:text-info",
        iconClass: "text-info dark:text-info",
        badge: "Announcement",
      };
  }
}

/** Renders the announcement banner component. */
export function AnnouncementBanner() {
  const { activeTenant } = useActiveTenant();
  const tenantId = activeTenant?.id;
  const { data: context } = useTenantContext(tenantId ?? null, { enabled: Boolean(tenantId) });
  const plan = context?.tenant?.plan ?? activeTenant?.plan;
  const roles = context?.membership?.roles;

  const { data: announcements } = useActiveAnnouncements(tenantId, plan, roles);
  const dismissMutation = useDismissAnnouncement(tenantId, plan, roles);

  const items = announcements ?? [];
  if (items.length === 0) {
    return null;
  }

  return (
    <div className="flex w-full flex-col gap-1.5">
      {items.map((ann: Announcement) => {
        const config = getSeverityConfig(ann.severity);
        const Icon = config.icon;

        return (
          <div
            key={ann.id}
            className={cn(
              "flex items-center justify-between gap-3 border-b px-4 py-2.5 text-xs transition-colors",
              config.containerClass,
            )}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Icon className={cn("size-4 shrink-0", config.iconClass)} />
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-semibold">{ann.title}</span>
                <span className="text-muted-foreground hidden sm:inline">•</span>
                <span className="truncate opacity-90">{ann.body}</span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {ann.link && (
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="hover:bg-foreground/10 dark:hover:bg-background/10 h-6 gap-1 px-2 text-xs"
                >
                  <Link href={ann.link} target="_blank" rel="noopener noreferrer">
                    <span>Learn More</span>
                    <ExternalLinkIcon className="size-3" />
                  </Link>
                </Button>
              )}

              {ann.dismissible && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="hover:bg-foreground/10 dark:hover:bg-background/10 size-6"
                  onClick={() => dismissMutation.mutate(ann.id)}
                  aria-label="Dismiss announcement"
                >
                  <XIcon className="size-3.5" />
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
