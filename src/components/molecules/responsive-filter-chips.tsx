"use client";

import { type ReactNode } from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";

import { ResponsiveOverflow } from "@/components/molecules/responsive-overflow";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export interface FilterChipOption<T extends string = string> {
  value: T;
  label: string;
  count?: number;
  icon?: ReactNode;
  badgeClassName?: string;
}

export interface ResponsiveFilterChipsProps<T extends string = string> {
  label: string;
  options: ReadonlyArray<FilterChipOption<T>>;
  value: T;
  onChange: (value: T) => void;
  activeVariant?: "secondary" | "default";
  inactiveVariant?: "outline" | "ghost";
  size?: "sm" | "default";
  gap?: number;
  className?: string;
  buttonClassName?: string;
}

/**
 * Single-row responsive filter button strip powered by ResponsiveOverflow.
 * Automatically sweeps overflowing options into an accessible "More" dropdown menu.
 */
export function ResponsiveFilterChips<T extends string = string>({
  label,
  options,
  value,
  onChange,
  activeVariant = "secondary",
  inactiveVariant = "outline",
  size = "sm",
  gap = 6,
  className,
  buttonClassName,
}: ResponsiveFilterChipsProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn("min-w-0 flex-1", className)}>
      <ResponsiveOverflow
        mode="horizontal"
        gap={gap}
        className="w-full min-w-0"
        renderMore={(hiddenCount, hiddenIndices) => {
          const hiddenOptions = hiddenIndices
            .map((index) => options[index])
            .filter((opt): opt is FilterChipOption<T> => Boolean(opt));
          const activeHidden = hiddenOptions.find((opt) => opt.value === value);

          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  size={size}
                  variant={activeHidden ? activeVariant : inactiveVariant}
                  aria-pressed={Boolean(activeHidden)}
                  className={cn("shrink-0 gap-1.5 whitespace-nowrap", buttonClassName)}
                >
                  <span>
                    {activeHidden
                      ? `${activeHidden.label} (+${hiddenCount})`
                      : `More (+${hiddenCount})`}
                  </span>
                  <ChevronDownIcon aria-hidden="true" className="size-3.5 opacity-70" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-44">
                {hiddenOptions.map((option) => {
                  const selected = option.value === value;
                  return (
                    <DropdownMenuItem
                      key={option.value}
                      onSelect={() => onChange(option.value)}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="flex items-center gap-2 truncate">
                        {option.icon}
                        <span>{option.label}</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        {option.count !== undefined && (
                          <Badge
                            variant="outline"
                            className={cn("rounded-md px-1.5 py-0 text-xs", option.badgeClassName)}
                          >
                            {option.count}
                          </Badge>
                        )}
                        {selected && (
                          <CheckIcon aria-hidden="true" className="text-primary size-3.5" />
                        )}
                      </span>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        }}
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Button
              key={option.value}
              type="button"
              size={size}
              aria-pressed={selected}
              variant={selected ? activeVariant : inactiveVariant}
              onClick={() => onChange(option.value)}
              className={cn("shrink-0 gap-1.5 whitespace-nowrap", buttonClassName)}
            >
              {option.icon}
              <span>{option.label}</span>
              {option.count !== undefined && (
                <Badge
                  variant="outline"
                  className={cn("ml-0.5 rounded-md px-1 py-0 text-xs", option.badgeClassName)}
                >
                  {option.count}
                </Badge>
              )}
            </Button>
          );
        })}
      </ResponsiveOverflow>
    </div>
  );
}
