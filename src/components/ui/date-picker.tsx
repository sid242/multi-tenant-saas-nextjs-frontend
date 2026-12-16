"use client";

import { useState } from "react";
import { CalendarIcon, ClockIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Typography } from "@/components/ui/typography";
import { formatDateOnly } from "@/lib/format";
import { cn } from "@/lib/utils";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

export interface ParsedDateValue {
  datePart: string;
  timePart: string;
}

/**
 * Formats a local Date instance as `"YYYY-MM-DD"`.
 */
export function formatLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Formats a local Date instance as `"YYYY-MM-DDTHH:mm"`.
 */
export function formatLocalIsoDateTime(date: Date): string {
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${formatLocalIsoDate(date)}T${hh}:${mm}`;
}

/**
 * Parses a `"YYYY-MM-DD"`, `"YYYY-MM-DDTHH:mm"`, or ISO datetime string into local parts.
 */
export function parseDatePickerValue(raw?: string | null): ParsedDateValue {
  const value = (raw ?? "").trim();
  if (!value) return { datePart: "", timePart: "" };

  const localMatch = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?$/.exec(value);
  if (localMatch) {
    return {
      datePart: localMatch[1] ?? "",
      timePart: localMatch[2] ?? "",
    };
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { datePart: "", timePart: "" };
  }

  return {
    datePart: formatLocalIsoDate(parsed),
    timePart: `${String(parsed.getHours()).padStart(2, "0")}:${String(parsed.getMinutes()).padStart(2, "0")}`,
  };
}

function parseLocalDate(isoDate?: string): Date | null {
  if (!isoDate) return null;
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function normalizeTime(value?: string | null, fallback = "09:00"): [string, string] {
  const match = /^(\d{2}):(\d{2})/.exec((value ?? "").trim());
  const hh = match?.[1] && HOURS.includes(match[1]) ? match[1] : fallback.slice(0, 2);
  const mm = match?.[2] && MINUTES.includes(match[2]) ? match[2] : fallback.slice(3, 5);
  return [hh, mm];
}

export interface TimePickerProps {
  id?: string;
  value?: string | null;
  onChange?: (value: string) => void;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

/**
 * Shadcn Select-based 24-hour `HH:mm` time picker (no native HTML time input).
 */
export function TimePicker({
  id,
  value,
  onChange,
  disabled = false,
  className,
  ariaLabel = "Time",
}: TimePickerProps) {
  const [hour, minute] = normalizeTime(value);

  return (
    <div id={id} className={cn("flex items-center gap-1.5", className)}>
      <ClockIcon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
      <Select
        value={hour}
        disabled={disabled}
        onValueChange={(nextHour) => onChange?.(`${nextHour}:${minute}`)}
      >
        <SelectTrigger aria-label={`${ariaLabel} hour`} className="h-8 w-16 px-2 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-60">
          {HOURS.map((h) => (
            <SelectItem key={h} value={h} className="text-xs">
              {h}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span className="text-muted-foreground text-xs font-medium">:</span>
      <Select
        value={minute}
        disabled={disabled}
        onValueChange={(nextMinute) => onChange?.(`${hour}:${nextMinute}`)}
      >
        <SelectTrigger aria-label={`${ariaLabel} minute`} className="h-8 w-16 px-2 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-60">
          {MINUTES.map((m) => (
            <SelectItem key={m} value={m} className="text-xs">
              {m}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export interface DatePickerProps {
  id?: string;
  value?: string | null;
  onChange?: (value: string) => void;
  includeTime?: boolean;
  min?: string;
  max?: string;
  placeholder?: string;
  disabled?: boolean;
  clearable?: boolean;
  error?: boolean;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  className?: string;
}

/**
 * Shadcn Popover + Calendar + TimePicker input component.
 * Stores `"YYYY-MM-DD"` when `includeTime=false`, or `"YYYY-MM-DDTHH:mm"` when `includeTime=true`.
 */
export function DatePicker({
  id,
  value,
  onChange,
  includeTime = false,
  min,
  max,
  placeholder,
  disabled = false,
  clearable = true,
  error = false,
  ariaLabel,
  ariaDescribedBy,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);

  const { datePart, timePart } = parseDatePickerValue(value);
  const effectiveTime = timePart || "09:00";
  const selectedDate = parseLocalDate(datePart);
  const minDate = parseLocalDate(parseDatePickerValue(min).datePart);
  const maxDate = parseLocalDate(parseDatePickerValue(max).datePart);

  const [monthDate, setMonthDate] = useState<Date>(() => selectedDate ?? new Date());

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setMonthDate(selectedDate ?? new Date());
    }
    setOpen(nextOpen);
  };

  const handleSelectDate = (date: Date) => {
    const isoDate = formatLocalIsoDate(date);
    if (includeTime) {
      onChange?.(`${isoDate}T${effectiveTime}`);
    } else {
      onChange?.(isoDate);
      setOpen(false);
    }
  };

  const handleTimeChange = (nextTime: string) => {
    const baseDate = datePart || formatLocalIsoDate(new Date());
    onChange?.(`${baseDate}T${nextTime}`);
  };

  const resolvedPlaceholder = placeholder ?? (includeTime ? "Pick date & time" : "Pick a date");

  const displayLabel = datePart
    ? includeTime
      ? `${formatDateOnly(datePart)} · ${effectiveTime}`
      : formatDateOnly(datePart)
    : resolvedPlaceholder;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <div className={cn("relative flex items-center", className)}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-label={ariaLabel}
            aria-describedby={ariaDescribedBy}
            aria-invalid={error || undefined}
            className={cn(
              "h-9 w-full justify-start gap-2 text-left font-normal",
              clearable && datePart ? "pr-8" : "pr-3",
              !datePart && "text-muted-foreground",
              error && "border-destructive",
            )}
          >
            <CalendarIcon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{displayLabel}</span>
          </Button>
        </PopoverTrigger>

        {clearable && datePart && !disabled ? (
          <button
            type="button"
            aria-label={`Clear ${ariaLabel ?? "date"}`}
            onClick={(e) => {
              e.stopPropagation();
              onChange?.("");
            }}
            className="text-muted-foreground hover:text-foreground absolute right-2.5 flex size-4 items-center justify-center rounded-sm"
          >
            <XIcon className="size-3.5" />
          </button>
        ) : null}
      </div>

      <PopoverContent align="start" className="w-72 space-y-3 p-3">
        <Calendar
          month={monthDate}
          selected={selectedDate}
          minDate={minDate}
          maxDate={maxDate}
          onMonthChange={setMonthDate}
          onSelect={handleSelectDate}
        />

        {includeTime ? (
          <div className="flex items-center justify-between gap-2 border-t pt-2.5">
            <Typography variant="help" className="shrink-0 font-medium">
              Time
            </Typography>
            <TimePicker
              value={effectiveTime}
              onChange={handleTimeChange}
              ariaLabel={ariaLabel ?? "Time"}
            />
          </div>
        ) : null}

        <div className="flex items-center justify-between border-t pt-2 text-xs">
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setMonthDate(now);
              if (includeTime) {
                onChange?.(formatLocalIsoDateTime(now));
              } else {
                onChange?.(formatLocalIsoDate(now));
                setOpen(false);
              }
            }}
            className="text-primary font-medium hover:underline"
          >
            {includeTime ? "Now" : "Today"}
          </button>

          <div className="flex items-center gap-3">
            {clearable ? (
              <button
                type="button"
                onClick={() => {
                  onChange?.("");
                  setOpen(false);
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                Clear
              </button>
            ) : null}
            {includeTime ? (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="h-7 px-2.5 text-xs"
                onClick={() => setOpen(false)}
              >
                Done
              </Button>
            ) : null}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
