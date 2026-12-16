"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import {
  ControlledInput,
  ControlledSelect,
  ControlledTimePicker,
  FormWrapper,
} from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";

import { createShiftSchema, type CreateDepartmentInput, type CreateShiftInput } from "../schemas";
import type { Department, Shift } from "../types";

const departmentFormSchema = z.object({
  name: z.string().trim().min(1, "Department name is required").max(120),
  code: z.string().trim().max(40),
  parentId: z.string(),
});
type DepartmentFormValues = z.infer<typeof departmentFormSchema>;
const shiftFormSchema = createShiftSchema.extend({
  timezone: z.string().trim().min(1).max(64),
});

interface DepartmentFormProps {
  department?: Department | null;
  departments: Department[];
  pending: boolean;
  onSubmit: (input: CreateDepartmentInput) => Promise<void>;
  onCancel?: () => void;
  compact?: boolean;
}

export function DepartmentForm({
  department,
  departments,
  pending,
  onSubmit,
  onCancel,
  compact = false,
}: DepartmentFormProps) {
  const methods = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentFormSchema),
    defaultValues: {
      name: department?.name ?? "",
      code: department?.code ?? "",
      parentId: department?.parentId ?? "NONE",
    },
  });
  return (
    <FormWrapper
      methods={methods}
      onSubmit={async (values) => {
        await onSubmit({
          name: values.name,
          code: values.code || null,
          parentId: values.parentId === "NONE" ? null : values.parentId,
        });
        if (!department) methods.reset();
      }}
      className={compact ? "grid gap-4 sm:grid-cols-2" : "grid gap-4 sm:grid-cols-4 sm:items-end"}
    >
      <ControlledInput name="name" label="Name" placeholder="Enterprise Sales" required />
      <ControlledInput name="code" label="Code" placeholder="ENT-SLS" />
      <ControlledSelect
        name="parentId"
        label="Parent department"
        returnPrimitiveValue
        isClearable={false}
        options={[
          { value: "NONE", label: "None (top-level)" },
          ...departments
            .filter((item) => item.id !== department?.id)
            .map((item) => ({ value: item.id, label: item.name })),
        ]}
      />
      <div className="flex gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={pending || methods.formState.isSubmitting}>
          {department ? "Save" : "Create"}
        </Button>
      </div>
    </FormWrapper>
  );
}

interface ShiftFormProps {
  shift?: Shift | null;
  pending: boolean;
  onSubmit: (input: CreateShiftInput) => Promise<void>;
  onCancel?: () => void;
  compact?: boolean;
}

export function ShiftForm({ shift, pending, onSubmit, onCancel, compact = false }: ShiftFormProps) {
  const methods = useForm<CreateShiftInput>({
    resolver: zodResolver(shiftFormSchema),
    defaultValues: {
      name: shift?.name ?? "",
      startTime: shift?.startTime ?? "09:00",
      endTime: shift?.endTime ?? "18:00",
      timezone: shift?.timezone ?? "UTC",
    },
  });
  return (
    <FormWrapper
      methods={methods}
      onSubmit={async (values) => {
        await onSubmit(values);
        if (!shift) methods.reset();
      }}
      className={compact ? "grid gap-4 sm:grid-cols-2" : "grid gap-4 sm:grid-cols-5 sm:items-end"}
    >
      <ControlledInput name="name" label="Name" placeholder="Day Shift" required />
      <ControlledTimePicker name="startTime" label="Start (HH:MM)" required />
      <ControlledTimePicker name="endTime" label="End (HH:MM)" required />
      <ControlledInput name="timezone" label="Timezone" required />
      <div className="flex gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={pending || methods.formState.isSubmitting}>
          {shift ? "Save" : "Create"}
        </Button>
      </div>
    </FormWrapper>
  );
}
