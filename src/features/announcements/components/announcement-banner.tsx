"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ExternalLinkIcon,
  InfoIcon,
  SparklesIcon,
  XIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Typography } from "@/components/ui/typography";
import { useActiveTenant, useTenantContext } from "@/features/tenants";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

import { useActiveAnnouncements, useDismissAnnouncement } from "../queries";
import type { Announcement, AnnouncementSeverity } from "../types";

const LONG_ANNOUNCEMENT_THRESHOLD = 70;

function isExpandableAnnouncement(ann: Announcement): boolean {
  const body = ann.body ?? "";
  return body.includes("\n") || body.trim().length > LONG_ANNOUNCEMENT_THRESHOLD;
}

function getInlinePreview(body: string): string {
  return body.replace(/\s+/g, " ").trim();
}

function getSeverityConfig(severity: AnnouncementSeverity) {
  switch (severity) {
    case "INCIDENT":
      return {
        icon: AlertCircleIcon,
        containerClass:
          "border-destructive/30 bg-destructive/10 text-destructive dark:text-destructive",
        iconClass: "text-destructive dark:text-destructive",
        badge: "Incident",
        badgeVariant: "destructive" as const,
      };
    case "MAINTENANCE":
      return {
        icon: AlertTriangleIcon,
        containerClass: "border-warning/30 bg-warning/10 text-warning dark:text-warning",
        iconClass: "text-warning dark:text-warning",
        badge: "Maintenance",
        badgeVariant: "warning" as const,
      };
    case "FEATURE":
      return {
        icon: SparklesIcon,
        containerClass: "border-info/30 bg-info/10 text-info dark:text-info",
        iconClass: "text-info dark:text-info",
        badge: "New Feature",
        badgeVariant: "info" as const,
      };
    case "INFO":
    default:
      return {
        icon: InfoIcon,
        containerClass: "border-info/30 bg-info/10 text-info dark:text-info",
        iconClass: "text-info dark:text-info",
        badge: "Announcement",
        badgeVariant: "info" as const,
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
  const [selected, setSelected] = useState<Announcement | null>(null);

  const items = announcements ?? [];
  if (items.length === 0) {
    return null;
  }

  const selectedConfig = selected ? getSeverityConfig(selected.severity) : null;
  const SelectedIcon = selectedConfig?.icon;

  return (
    <>
      <div className="flex w-full flex-col gap-1.5">
        {items.map((ann: Announcement) => {
          const config = getSeverityConfig(ann.severity);
          const Icon = config.icon;
          const expandable = isExpandableAnnouncement(ann);
          const hasActions = Boolean(expandable || ann.link || ann.dismissible);

          return (
            <div
              key={ann.id}
              className={cn(
                "flex flex-col gap-2 border-b px-3 py-2.5 text-xs transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4",
                config.containerClass,
              )}
            >
              <button
                type="button"
                onClick={() => setSelected(ann)}
                className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5 text-left focus-visible:underline focus-visible:outline-none sm:items-center"
                aria-label={`View announcement: ${ann.title}`}
              >
                <Icon className={cn("mt-0.5 size-4 shrink-0 sm:mt-0", config.iconClass)} />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-x-2">
                  <span className="line-clamp-1 font-semibold sm:max-w-72 sm:shrink-0 sm:truncate">
                    {ann.title}
                  </span>
                  <span className="text-muted-foreground hidden shrink-0 sm:inline">•</span>
                  <span className="line-clamp-2 opacity-90 sm:line-clamp-1">
                    {getInlinePreview(ann.body)}
                  </span>
                </div>
              </button>

              {hasActions && (
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 pl-6 sm:flex-nowrap sm:gap-2 sm:pl-0">
                  {expandable && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="hover:bg-foreground/10 dark:hover:bg-background/10 h-7 px-2 text-xs font-medium sm:h-6"
                      onClick={() => setSelected(ann)}
                    >
                      Read more
                    </Button>
                  )}

                  {ann.link && (
                    <Button
                      asChild
                      variant="ghost"
                      size="sm"
                      className="hover:bg-foreground/10 dark:hover:bg-background/10 h-7 gap-1 px-2 text-xs sm:h-6"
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
                      className="hover:bg-foreground/10 dark:hover:bg-background/10 ml-auto size-7 sm:ml-0 sm:size-6"
                      onClick={() => dismissMutation.mutate(ann.id)}
                      aria-label="Dismiss announcement"
                    >
                      <XIcon className="size-3.5" />
                    </Button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        {selected && selectedConfig && SelectedIcon && (
          <DialogContent className="max-h-[90dvh] p-4 sm:max-w-xl sm:p-6">
            <DialogHeader className="text-left">
              <div className="flex flex-wrap items-center gap-2 pr-8">
                <Badge variant={selectedConfig.badgeVariant} className="gap-1">
                  <SelectedIcon className="size-3" />
                  <span>{selectedConfig.badge}</span>
                </Badge>
                {selected.startsAt && (
                  <Typography variant="help" as="span">
                    Posted {formatDate(selected.startsAt)}
                  </Typography>
                )}
                {selected.endsAt && (
                  <Typography variant="help" as="span">
                    • Until {formatDate(selected.endsAt)}
                  </Typography>
                )}
              </div>
              <DialogTitle className="pt-1 pr-6 leading-snug">{selected.title}</DialogTitle>
              <DialogDescription className="sr-only">
                Full {selectedConfig.badge.toLowerCase()} details
              </DialogDescription>
            </DialogHeader>

            <div className="bg-muted/40 border-border/60 max-h-[55vh] overflow-y-auto rounded-xl border p-4">
              <Typography
                variant="p"
                className="text-sm leading-relaxed break-words whitespace-pre-wrap"
              >
                {selected.body}
              </Typography>
            </div>

            <DialogFooter className="gap-2 sm:justify-between">
              <div>
                {selected.dismissible && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={dismissMutation.isPending}
                    onClick={() =>
                      dismissMutation.mutate(selected.id, {
                        onSuccess: () => setSelected(null),
                      })
                    }
                  >
                    Dismiss announcement
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                {selected.link && (
                  <Button asChild variant="outline" size="sm" className="gap-1.5">
                    <Link href={selected.link} target="_blank" rel="noopener noreferrer">
                      <span>Learn More</span>
                      <ExternalLinkIcon className="size-3.5" />
                    </Link>
                  </Button>
                )}
                <Button type="button" size="sm" onClick={() => setSelected(null)}>
                  Close
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
