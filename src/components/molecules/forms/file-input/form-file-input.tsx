import { Controller, useFormContext, type FieldPath, type FieldValues } from "react-hook-form";

import { ControlledFileInput } from "./controlled-file-input";

export function FormFileInput<T extends FieldValues>({
  name,
  label,
  disabled,
}: {
  name: FieldPath<T>;
  label: string;
  disabled?: boolean;
}) {
  const { control } = useFormContext<T>();
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const value: unknown = field.value;
        return (
          <ControlledFileInput
            id={name}
            label={label}
            value={value instanceof File ? value : null}
            onChange={field.onChange}
            error={fieldState.error?.message}
            disabled={disabled}
          />
        );
      }}
    />
  );
}
