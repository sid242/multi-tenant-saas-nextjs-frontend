"use client";

import { useMemo, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export interface CalendarProps {
  selected?: Date | null;
  onSelect?: (date: Date) => void;
  month?: Date;
  defaultMonth?: Date;
  onMonthChange?: (nextMonth: Date) => void;
  minDate?: Date | null;
  maxDate?: Date | null;
  className?: string;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Shadcn-styled monthly calendar grid with month/year selectors and min/max bounds.
 */
export function Calendar({
  selected,
  onSelect,
  month: controlledMonth,
  defaultMonth,
  onMonthChange,
  minDate,
  maxDate,
  className,
}: CalendarProps) {
  const [internalMonth, setInternalMonth] = useState<Date>(
    () => defaultMonth ?? selected ?? new Date(),
  );
  const activeMonth = controlledMonth ?? internalMonth;
  const year = activeMonth.getFullYear();
  const month = activeMonth.getMonth();

  const updateMonth = (next: Date) => {
    if (!controlledMonth) {
      setInternalMonth(next);
    }
    onMonthChange?.(next);
  };

  const todayIso = toIsoDate(new Date());
  const selectedIso = selected ? toIsoDate(selected) : null;
  const minTime = minDate ? startOfDay(minDate).getTime() : null;
  const maxTime = maxDate ? startOfDay(maxDate).getTime() : null;

  const years = useMemo(() => {
    const baseYear = new Date().getFullYear();
    const minY = Math.min(baseYear - 15, year, selected?.getFullYear() ?? baseYear);
    const maxY = Math.max(baseYear + 10, year, selected?.getFullYear() ?? baseYear);
    const list: number[] = [];
    for (let y = minY; y <= maxY; y++) list.push(y);
    return list;
  }, [year, selected]);

  const cells = useMemo(() => {
    const firstOfMonth = new Date(year, month, 1);
    const startDay = firstOfMonth.getDay();
    const gridStart = new Date(year, month, 1 - startDay);
    const list: Date[] = [];
    for (let i = 0; i < 42; i++) {
      list.push(new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i));
    }
    return list;
  }, [year, month]);

  return (
    <div className={cn("space-y-3 select-none", className)}>
      <div className="flex items-center justify-between gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Previous month"
          onClick={() => updateMonth(new Date(year, month - 1, 1))}
        >
          <ChevronLeftIcon className="size-4" />
        </Button>

        <div className="flex items-center gap-1">
          <Select
            value={String(month)}
            onValueChange={(val) => updateMonth(new Date(year, Number(val), 1))}
          >
            <SelectTrigger aria-label="Select month" className="h-7 w-28 px-2 text-xs font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((label, idx) => (
                <SelectItem key={label} value={String(idx)} className="text-xs">
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={String(year)}
            onValueChange={(val) => updateMonth(new Date(Number(val), month, 1))}
          >
            <SelectTrigger aria-label="Select year" className="h-7 w-20 px-2 text-xs font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((y) => (
                <SelectItem key={y} value={String(y)} className="text-xs">
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Next month"
          onClick={() => updateMonth(new Date(year, month + 1, 1))}
        >
          <ChevronRightIcon className="size-4" />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center">
        {WEEKDAYS.map((day) => (
          <div key={day} className="text-muted-foreground py-1 text-xs font-medium">
            {day}
          </div>
        ))}

        {cells.map((cell) => {
          const iso = toIsoDate(cell);
          const cellTime = startOfDay(cell).getTime();
          const isCurrentMonth = cell.getMonth() === month;
          const isToday = iso === todayIso;
          const isSelected = selectedIso === iso;
          const isDisabled =
            (minTime !== null && cellTime < minTime) || (maxTime !== null && cellTime > maxTime);

          return (
            <button
              key={iso}
              type="button"
              disabled={isDisabled}
              aria-label={cell.toDateString()}
              aria-pressed={isSelected}
              onClick={() => onSelect?.(cell)}
              className={cn(
                "mx-auto flex size-8 items-center justify-center rounded-md text-xs transition-colors",
                !isCurrentMonth && "text-muted-foreground/45",
                isCurrentMonth && !isSelected && !isDisabled && "hover:bg-muted text-foreground",
                isToday && !isSelected && "border-primary/50 text-primary border font-semibold",
                isSelected && "bg-primary text-primary-foreground font-semibold",
                isDisabled && "pointer-events-none opacity-35",
              )}
            >
              {cell.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
