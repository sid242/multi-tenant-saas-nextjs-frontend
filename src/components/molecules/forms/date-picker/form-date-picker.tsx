"use client";

import { useId, type ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import {
  DatePicker,
  TimePicker,
  type DatePickerProps,
  type TimePickerProps,
} from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

export interface FormDatePickerProps extends Omit<
  DatePickerProps,
  "error" | "ariaDescribedBy" | "ariaLabel"
> {
  name?: string;
  label?: ReactNode;
  error?: string;
  hint?: string;
  description?: string;
  helperText?: string;
  badge?: ReactNode;
  badgeClassName?: string;
  required?: boolean;
  "aria-label"?: string;
  containerClassName?: string;
  labelClassName?: string;
  errorClassName?: string;
}

/**
 * Form field wrapper around shadcn `<DatePicker />` matching `FormInput` & `FormSelect`.
 */
export function FormDatePicker({
  id,
  name,
  label,
  error,
  hint,
  description,
  helperText,
  badge,
  badgeClassName,
  required,
  "aria-label": ariaLabel,
  containerClassName,
  labelClassName,
  errorClassName,
  className,
  ...props
}: FormDatePickerProps) {
  const autoId = useId();
  const fieldId = id ?? name ?? autoId;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const resolvedHint = hint ?? description ?? helperText;
  const describedBy = error ? errorId : resolvedHint ? hintId : undefined;

  return (
    <div className={cn("grid min-w-0 gap-1.5", containerClassName)}>
      {label || badge ? (
        <div className="flex items-center justify-between">
          {label ? (
            <Label htmlFor={fieldId} className={cn(error && "text-destructive", labelClassName)}>
              {label}
              {required ? <span className="text-destructive ml-1">*</span> : null}
            </Label>
          ) : null}
          {badge ? (
            <Badge variant="secondary" className={cn("px-1.5 py-0 text-xs", badgeClassName)}>
              {badge}
            </Badge>
          ) : null}
        </div>
      ) : null}

      <DatePicker
        id={fieldId}
        error={Boolean(error)}
        ariaLabel={ariaLabel ?? (typeof label === "string" ? label : undefined)}
        ariaDescribedBy={describedBy}
        className={className}
        {...props}
      />

      {error ? (
        <Typography
          id={errorId}
          variant="help"
          color="destructive"
          className={cn("font-medium", errorClassName)}
          role="alert"
        >
          {error}
        </Typography>
      ) : resolvedHint ? (
        <Typography id={hintId} variant="help">
          {resolvedHint}
        </Typography>
      ) : null}
    </div>
  );
}

export interface FormTimePickerProps extends Omit<TimePickerProps, "ariaLabel"> {
  name?: string;
  label?: ReactNode;
  error?: string;
  hint?: string;
  description?: string;
  helperText?: string;
  required?: boolean;
  containerClassName?: string;
  labelClassName?: string;
  errorClassName?: string;
}

/**
 * Form field wrapper around shadcn `<TimePicker />` for `HH:mm` values.
 */
export function FormTimePicker({
  id,
  name,
  label,
  error,
  hint,
  description,
  helperText,
  required,
  containerClassName,
  labelClassName,
  errorClassName,
  className,
  ...props
}: FormTimePickerProps) {
  const autoId = useId();
  const fieldId = id ?? name ?? autoId;
  const resolvedHint = hint ?? description ?? helperText;

  return (
    <div className={cn("grid min-w-0 gap-1.5", containerClassName)}>
      {label ? (
        <Label htmlFor={fieldId} className={cn(error && "text-destructive", labelClassName)}>
          {label}
          {required ? <span className="text-destructive ml-1">*</span> : null}
        </Label>
      ) : null}

      <TimePicker
        id={fieldId}
        ariaLabel={typeof label === "string" ? label : undefined}
        className={className}
        {...props}
      />

      {error ? (
        <Typography
          variant="help"
          color="destructive"
          className={cn("font-medium", errorClassName)}
          role="alert"
        >
          {error}
        </Typography>
      ) : resolvedHint ? (
        <Typography variant="help">{resolvedHint}</Typography>
      ) : null}
    </div>
  );
}
