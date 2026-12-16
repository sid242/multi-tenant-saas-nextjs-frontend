"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { RotateCcwIcon, SlidersHorizontalIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

const mobileQuery = "(max-width: 767px)";
const subscribeToViewport = (notify: () => void) => {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};
const isMobileViewport = () => window.matchMedia(mobileQuery).matches;
const serverViewport = () => false;

export interface FilterBarItem {
  id: string;
  label: string;
  /**
   * - "always": stays in the single row on both mobile and desktop (e.g. search input)
   * - "primary": stays in the single row on desktop (md+), moves into "More filters" on mobile
   * - "secondary": always lives in "More filters"
   */
  priority?: "always" | "primary" | "secondary";
  /** Whether this filter currently has an active non-default value. */
  active?: boolean;
  /** Control element to render. */
  render: ReactNode;
}

export interface FilterBarProps {
  label: string;
  /** Legacy/simple inline filter controls rendered in a single row. */
  children?: ReactNode;
  /** Structured responsive filters with automatic single-row + "More filters" drawer/dropdown. */
  filters?: FilterBarItem[];
  /** Right-aligned primary actions (e.g. Create button, Export). */
  actions?: ReactNode;
  /** Optional reset callback shown when filters are active. */
  onResetFilters?: () => void;
  /** Maximum number of overflow filters before switching from dropdown popover to side drawer. */
  drawerThreshold?: number;
  /** Label for the overflow trigger button. */
  moreFiltersLabel?: string;
  className?: string;
}

export function FilterBar({
  label,
  children,
  filters,
  actions,
  onResetFilters,
  drawerThreshold = 3,
  moreFiltersLabel = "More filters",
  className,
}: FilterBarProps) {
  const isMobile = useSyncExternalStore(subscribeToViewport, isMobileViewport, serverViewport);
  const [open, setOpen] = useState(false);

  if (!filters || filters.length === 0) {
    return (
      <div
        role="group"
        aria-label={label}
        className={cn(
          "bg-card border-border/80 flex flex-nowrap items-center justify-between gap-2 overflow-x-auto rounded-2xl border p-3 shadow-xs",
          className,
        )}
      >
        <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-2">{children}</div>
        {actions && <div className="flex shrink-0 flex-nowrap items-center gap-2">{actions}</div>}
      </div>
    );
  }

  const inlineFilters = filters.filter((item) => {
    const priority = item.priority ?? "primary";
    if (priority === "always") return true;
    if (priority === "primary") return !isMobile;
    return false;
  });

  const overflowFilters = filters.filter((item) => {
    const priority = item.priority ?? "primary";
    if (priority === "secondary") return true;
    if (priority === "primary") return isMobile;
    return false;
  });

  const activeOverflowCount = overflowFilters.filter((item) => item.active).length;
  const anyActive = filters.some((item) => item.active);
  const useSideDrawer = overflowFilters.length > drawerThreshold;

  const overflowBody = (
    <div className="space-y-3">
      {overflowFilters.map((item) => (
        <div key={item.id} className="space-y-1.5">
          <Typography variant="help" weight="medium">
            {item.label}
          </Typography>
          <div>{item.render}</div>
        </div>
      ))}
    </div>
  );

  const triggerButton = (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="h-9 shrink-0 gap-1.5 rounded-xl px-3 text-xs"
      aria-label={moreFiltersLabel}
    >
      <SlidersHorizontalIcon className="size-3.5" />
      <span className="hidden sm:inline">{moreFiltersLabel}</span>
      {activeOverflowCount > 0 && (
        <Badge variant="secondary" className="ml-0.5 h-4 min-w-4 px-1 text-[10px] tabular-nums">
          {activeOverflowCount}
        </Badge>
      )}
    </Button>
  );

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "bg-card border-border/80 flex flex-nowrap items-center justify-between gap-2 rounded-2xl border p-3 shadow-xs",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-2">
        {inlineFilters.map((item) => (
          <div key={item.id} className={item.priority === "always" ? "min-w-0 flex-1" : "shrink-0"}>
            {item.render}
          </div>
        ))}
        {children}

        {overflowFilters.length > 0 &&
          (useSideDrawer ? (
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>{triggerButton}</SheetTrigger>
              <SheetContent side="right" className="flex w-full flex-col sm:max-w-sm">
                <SheetHeader>
                  <SheetTitle>{moreFiltersLabel}</SheetTitle>
                  <SheetDescription>Refine records using additional filters.</SheetDescription>
                </SheetHeader>
                <div className="flex-1 overflow-y-auto px-4 py-2">{overflowBody}</div>
                {onResetFilters && anyActive && (
                  <SheetFooter className="border-t pt-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full gap-1.5"
                      onClick={() => {
                        onResetFilters();
                        setOpen(false);
                      }}
                    >
                      <RotateCcwIcon className="size-3.5" />
                      Reset filters
                    </Button>
                  </SheetFooter>
                )}
              </SheetContent>
            </Sheet>
          ) : (
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
              <PopoverContent align="end" className="w-80 space-y-3 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <Typography variant="h6" as="p" weight="semibold">
                    {moreFiltersLabel}
                  </Typography>
                  {onResetFilters && anyActive && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1 px-2 text-xs"
                      onClick={onResetFilters}
                    >
                      <RotateCcwIcon className="size-3" />
                      Reset
                    </Button>
                  )}
                </div>
                {overflowBody}
              </PopoverContent>
            </Popover>
          ))}
      </div>

      {actions && <div className="flex shrink-0 flex-nowrap items-center gap-2">{actions}</div>}
    </div>
  );
}
