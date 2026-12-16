"use client";

import {
  Controller,
  useFormContext,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";

import {
  FormDatePicker,
  FormTimePicker,
  type FormDatePickerProps,
  type FormTimePickerProps,
} from "./form-date-picker";

export interface ControlledDatePickerProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends Omit<FormDatePickerProps, "name" | "value" | "onChange"> {
  name: TName;
  control?: Control<TFieldValues>;
  handleChange?: (value: string) => void;
}

/**
 * Controlled Date/DateTime Picker integrated with React Hook Form (`FormWrapper` / `FormProvider`).
 */
export function ControlledDatePicker<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
  name,
  control,
  handleChange,
  error,
  ...props
}: ControlledDatePickerProps<TFieldValues, TName>) {
  const formContext = useFormContext<TFieldValues>();
  const resolvedControl = control ?? formContext?.control;

  if (!resolvedControl) {
    throw new Error(
      `ControlledDatePicker for "${String(name)}" must be used within a FormWrapper or passed an explicit "control" prop.`,
    );
  }

  return (
    <Controller
      name={name}
      control={resolvedControl}
      render={({ field, fieldState }) => (
        <FormDatePicker
          {...props}
          id={props.id ?? String(name)}
          name={field.name}
          value={typeof field.value === "string" ? field.value : ""}
          error={fieldState.error?.message ?? error}
          onChange={(val) => {
            field.onChange(val);
            handleChange?.(val);
          }}
        />
      )}
    />
  );
}

export interface ControlledTimePickerProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends Omit<FormTimePickerProps, "name" | "value" | "onChange"> {
  name: TName;
  control?: Control<TFieldValues>;
  handleChange?: (value: string) => void;
}

/**
 * Controlled 24-hour `HH:mm` Time Picker integrated with React Hook Form (`FormWrapper`).
 */
export function ControlledTimePicker<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
  name,
  control,
  handleChange,
  error,
  ...props
}: ControlledTimePickerProps<TFieldValues, TName>) {
  const formContext = useFormContext<TFieldValues>();
  const resolvedControl = control ?? formContext?.control;

  if (!resolvedControl) {
    throw new Error(
      `ControlledTimePicker for "${String(name)}" must be used within a FormWrapper or passed an explicit "control" prop.`,
    );
  }

  return (
    <Controller
      name={name}
      control={resolvedControl}
      render={({ field, fieldState }) => (
        <FormTimePicker
          {...props}
          id={props.id ?? String(name)}
          name={field.name}
          value={typeof field.value === "string" ? field.value : ""}
          error={fieldState.error?.message ?? error}
          onChange={(val) => {
            field.onChange(val);
            handleChange?.(val);
          }}
        />
      )}
    />
  );
}
