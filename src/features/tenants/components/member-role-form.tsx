"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledDatePicker, ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { getErrorMessage } from "@/lib/api/errors";

const schema = z.object({
  role: z.string().min(1),
  validTo: z
    .string()
    .refine((value) => !value || Number.isFinite(Date.parse(value)), "Enter a valid expiry date"),
});
export function MemberRoleForm({
  role,
  validTo,
  options,
  onSave,
}: {
  role: string;
  validTo?: string | null;
  options: { value: string; label: string }[];
  onSave: (role: string, validTo: string | null) => void | Promise<void>;
}) {
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      role,
      validTo: validTo
        ? new Date(Date.parse(validTo) - new Date(validTo).getTimezoneOffset() * 60_000)
            .toISOString()
            .slice(0, 16)
        : "",
    },
  });
  return (
    <FormWrapper
      methods={form}
      onSubmit={async (values) => {
        try {
          await onSave(values.role, values.validTo ? new Date(values.validTo).toISOString() : null);
          form.reset(values);
        } catch (error) {
          form.setError("root", { message: getErrorMessage(error) });
        }
      }}
    >
      {form.formState.errors.root?.message && (
        <Typography variant="small" color="destructive" role="alert">
          {form.formState.errors.root.message}
        </Typography>
      )}
      <ControlledSelect
        name="role"
        label="Workspace role"
        options={options}
        returnPrimitiveValue
        disabled={form.formState.isSubmitting}
      />
      <ControlledDatePicker
        name="validTo"
        label="Temporary expiry (optional)"
        includeTime
        disabled={form.formState.isSubmitting}
      />
      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="ghost"
          onClick={() => form.setValue("validTo", "", { shouldDirty: true })}
        >
          Clear expiry
        </Button>
        <Button type="submit" disabled={!form.formState.isDirty || form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Saving…" : "Save role assignment"}
        </Button>
      </div>
    </FormWrapper>
  );
}
