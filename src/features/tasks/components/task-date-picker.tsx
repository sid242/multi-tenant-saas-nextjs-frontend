"use client";

import { useState } from "react";
import { CalendarIcon, ClockIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDateOnly } from "@/lib/date";
import { cn } from "@/lib/utils";

import { TaskMiniCalendar } from "./task-mini-calendar";

interface TaskDatePickerProps {
  label?: string;
  value?: string | null;
  onChange: (value: string) => void;
  includeTime?: boolean;
  required?: boolean;
  placeholder?: string;
  error?: string;
}

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function TaskDatePicker({
  label,
  value,
  onChange,
  includeTime = false,
  required = false,
  placeholder = "Pick a date",
  error,
}: TaskDatePickerProps) {
  const [open, setOpen] = useState(false);

  const rawValue = value ?? "";
  const datePart = rawValue ? rawValue.slice(0, 10) : "";
  const timePart = includeTime && rawValue.includes("T") ? rawValue.slice(11, 16) : "09:00";

  const [monthDate, setMonthDate] = useState<Date>(() =>
    datePart ? new Date(`${datePart}T00:00:00`) : new Date(),
  );

  const handleSelectDate = (isoDate: string) => {
    if (includeTime) {
      onChange(`${isoDate}T${timePart || "09:00"}`);
    } else {
      onChange(isoDate);
      setOpen(false);
    }
  };

  const handleTimeChange = (nextTime: string) => {
    const baseDate = datePart || getTodayIso();
    onChange(`${baseDate}T${nextTime || "09:00"}`);
  };

  const displayLabel = datePart
    ? includeTime
      ? `${formatDateOnly(datePart)} · ${timePart}`
      : formatDateOnly(datePart)
    : placeholder;

  return (
    <div className="space-y-1.5">
      {label ? (
        <label className="text-sm leading-none font-medium">
          {label}
          {required ? <span className="text-destructive ml-0.5">*</span> : null}
        </label>
      ) : null}

      <Popover open={open} onOpenChange={setOpen}>
        <div className="relative flex items-center">
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className={cn(
                "w-full justify-start gap-2 pr-8 text-left font-normal",
                !datePart && "text-muted-foreground",
                error && "border-destructive",
              )}
            >
              <CalendarIcon className="text-muted-foreground size-4 shrink-0" />
              <span className="truncate">{displayLabel}</span>
            </Button>
          </PopoverTrigger>

          {datePart ? (
            <button
              type="button"
              aria-label={`Clear ${label ?? "date"}`}
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="text-muted-foreground hover:text-foreground absolute right-2.5 flex size-4 items-center justify-center rounded-sm"
            >
              <XIcon className="size-3.5" />
            </button>
          ) : null}
        </div>

        <PopoverContent align="start" className="w-64 space-y-3 p-3">
          <TaskMiniCalendar
            monthDate={monthDate}
            selectedDate={datePart || null}
            onMonthChange={setMonthDate}
            onSelectDate={handleSelectDate}
          />

          {includeTime ? (
            <div className="flex items-center gap-2 border-t pt-2.5">
              <ClockIcon className="text-muted-foreground size-4 shrink-0" />
              <Input
                type="time"
                value={timePart}
                onChange={(e) => handleTimeChange(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          ) : null}

          <div className="flex items-center justify-between border-t pt-2 text-xs">
            <button
              type="button"
              onClick={() => {
                const today = getTodayIso();
                setMonthDate(new Date());
                handleSelectDate(today);
              }}
              className="text-primary font-medium hover:underline"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="text-muted-foreground hover:text-foreground"
            >
              Clear
            </button>
          </div>
        </PopoverContent>
      </Popover>

      {error ? <p className="text-destructive text-xs">{error}</p> : null}
    </div>
  );
}
