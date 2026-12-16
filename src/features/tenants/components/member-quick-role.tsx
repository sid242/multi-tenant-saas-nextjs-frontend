"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { getErrorMessage } from "@/lib/api/errors";

const schema = z.object({ role: z.string().min(1) });
export function MemberQuickRole({
  memberId,
  name,
  role,
  options,
  disabled,
  onSave,
}: {
  memberId: string;
  name: string;
  role: string;
  options: { value: string; label: string }[];
  disabled: boolean;
  onSave: (memberId: string, role: string) => void | Promise<void>;
}) {
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), values: { role } });
  return (
    <FormWrapper
      methods={form}
      onSubmit={async (values) => {
        if (disabled) return;
        try {
          await onSave(memberId, values.role);
          form.reset(values);
        } catch (error) {
          form.setError("root", { message: getErrorMessage(error) });
        }
      }}
      className="flex flex-wrap items-start gap-2"
    >
      <ControlledSelect
        name="role"
        id={`member-role-${memberId}`}
        label={`Role for ${name}`}
        labelClassName="sr-only"
        options={options}
        returnPrimitiveValue
        disabled={disabled || form.formState.isSubmitting}
        isClearable={false}
        className="w-full sm:w-36"
      />
      {form.formState.isDirty && (
        <Button type="submit" size="sm" disabled={disabled || form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Saving…" : "Save"}
        </Button>
      )}
      {form.formState.errors.root?.message && (
        <Typography variant="help" color="destructive" role="alert">
          {form.formState.errors.root.message}
        </Typography>
      )}
    </FormWrapper>
  );
}
