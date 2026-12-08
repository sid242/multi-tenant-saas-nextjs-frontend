"use client";

import {
  Controller,
  useFormContext,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";

import { ControlledOtpInput } from "./controlled-otp-input";

export function FormOtpInput<T extends FieldValues>({
  name,
  control,
  label,
  disabled,
  autoFocus,
}: {
  name: FieldPath<T>;
  control?: Control<T>;
  label?: string;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const context = useFormContext<T>();
  return (
    <Controller
      control={control ?? context.control}
      name={name}
      render={({ field, fieldState }) => (
        <ControlledOtpInput
          name={field.name}
          ref={field.ref}
          value={typeof field.value === "string" ? field.value : ""}
          onChange={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
          label={label}
          disabled={disabled}
          autoFocus={autoFocus}
        />
      )}
    />
  );
}
