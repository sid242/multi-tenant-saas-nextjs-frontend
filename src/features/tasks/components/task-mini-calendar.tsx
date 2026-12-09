"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface TaskMiniCalendarProps {
  monthDate: Date;
  selectedDate: string | null;
  onMonthChange: (nextMonth: Date) => void;
  onSelectDate: (isoDate: string) => void;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function TaskMiniCalendar({
  monthDate,
  selectedDate,
  onMonthChange,
  onSelectDate,
}: TaskMiniCalendarProps) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const todayIso = toIsoDate(new Date());

  const firstOfMonth = new Date(year, month, 1);
  const startDayOfWeek = firstOfMonth.getDay();
  const gridStart = new Date(year, month, 1 - startDayOfWeek);

  const cells: Date[] = [];
  for (let i = 0; i < 42; i++) {
    cells.push(new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i));
  }

  const monthLabel = monthDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => onMonthChange(new Date(year, month - 1, 1))}
          className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-7 items-center justify-center rounded-md transition-colors"
        >
          <ChevronLeftIcon className="size-4" />
        </button>
        <span className="text-sm font-semibold">{monthLabel}</span>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => onMonthChange(new Date(year, month + 1, 1))}
          className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-7 items-center justify-center rounded-md transition-colors"
        >
          <ChevronRightIcon className="size-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center">
        {WEEKDAYS.map((day) => (
          <div key={day} className="text-muted-foreground py-1 text-[11px] font-medium">
            {day}
          </div>
        ))}

        {cells.map((cell) => {
          const iso = toIsoDate(cell);
          const isCurrentMonth = cell.getMonth() === month;
          const isToday = iso === todayIso;
          const isSelected = selectedDate === iso;

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onSelectDate(iso)}
              className={cn(
                "mx-auto flex size-7 items-center justify-center rounded-full text-xs transition-colors",
                !isCurrentMonth && "text-muted-foreground/45",
                isCurrentMonth && !isToday && "hover:bg-muted text-foreground",
                isSelected &&
                  !isToday &&
                  "ring-primary bg-primary/10 text-primary font-semibold ring-1",
                isToday && "bg-primary text-primary-foreground font-semibold",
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
