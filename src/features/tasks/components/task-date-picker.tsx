"use client";

import { FormDatePicker } from "@/components/molecules/forms";

interface TaskDatePickerProps {
  label?: string;
  value?: string | null;
  onChange: (value: string) => void;
  includeTime?: boolean;
  required?: boolean;
  placeholder?: string;
  error?: string;
}

/**
 * Task-scoped adapter around the shared shadcn `FormDatePicker` component.
 */
export function TaskDatePicker({
  label,
  value,
  onChange,
  includeTime = false,
  required = false,
  placeholder = "Pick a date",
  error,
}: TaskDatePickerProps) {
  return (
    <FormDatePicker
      label={label}
      value={value}
      onChange={onChange}
      includeTime={includeTime}
      required={required}
      placeholder={placeholder}
      error={error}
    />
  );
}
