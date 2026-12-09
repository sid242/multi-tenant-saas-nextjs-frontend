"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";

import {
  ControlledInput,
  ControlledSelect,
  ControlledSwitch,
  ControlledTextarea,
  FormWrapper,
} from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import type { TaskApi } from "../api";
import {
  PLATFORM_TASK_VISIBILITIES,
  TASK_PRIORITIES,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  TASK_STATUSES,
  TASK_VISIBILITY_LABELS,
  TENANT_TASK_VISIBILITIES,
} from "../constants";
import { useCreateTask, useUpdateTask } from "../queries";
import { taskFormSchema, type TaskFormValues, type TaskRecord } from "../schemas";
import { TaskDatePicker } from "./task-date-picker";

export interface AssigneeOption {
  id: string;
  label: string;
}

interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskApi: TaskApi;
  scopeId: string;
  task?: TaskRecord | null;
  defaultDate?: string | null;
  assigneeOptions?: AssigneeOption[];
  canAssign?: boolean;
}

function toDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function TaskFormDialog({
  open,
  onOpenChange,
  taskApi,
  scopeId,
  task,
  defaultDate,
  assigneeOptions = [],
  canAssign = false,
}: TaskFormDialogProps) {
  const isEditing = Boolean(task);
  const createMutation = useCreateTask(taskApi, scopeId);
  const updateMutation = useUpdateTask(taskApi, scopeId);

  const defaultVisibility = taskApi.scope === "platform" ? "PLATFORM" : "WORKSPACE";
  const visibilityOptions = (
    taskApi.scope === "platform" ? PLATFORM_TASK_VISIBILITIES : TENANT_TASK_VISIBILITIES
  ).map((v) => ({ value: v, label: TASK_VISIBILITY_LABELS[v] }));

  const methods = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "TODO",
      priority: "MEDIUM",
      visibility: defaultVisibility,
      isAllDay: true,
      startDate: defaultDate ?? "",
      dueDate: defaultDate ?? "",
      startsAt: "",
      endsAt: "",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      estimatedMinutes: "",
      primaryAssigneeMemberId: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (task) {
      const primary = task.assignees?.find((a) => a.role === "PRIMARY");
      methods.reset({
        title: task.title,
        description: task.description ?? "",
        status: task.status,
        priority: task.priority,
        visibility: task.visibility as TaskFormValues["visibility"],
        isAllDay: task.isAllDay,
        startDate: task.startDate ?? "",
        dueDate: task.dueDate ?? "",
        startsAt: toDatetimeLocalValue(task.startsAt),
        endsAt: toDatetimeLocalValue(task.endsAt),
        timezone: task.timezone ?? (Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"),
        estimatedMinutes: task.estimatedMinutes != null ? String(task.estimatedMinutes) : "",
        primaryAssigneeMemberId: primary?.memberId ?? "",
      });
    } else {
      methods.reset({
        title: "",
        description: "",
        status: "TODO",
        priority: "MEDIUM",
        visibility: defaultVisibility,
        isAllDay: true,
        startDate: defaultDate ?? "",
        dueDate: defaultDate ?? "",
        startsAt: "",
        endsAt: "",
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
        estimatedMinutes: "",
        primaryAssigneeMemberId: "",
      });
    }
  }, [open, task, defaultDate, defaultVisibility, methods]);

  const isAllDay = useWatch({ control: methods.control, name: "isAllDay" });
  const pending = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values: TaskFormValues) => {
    const estimated = values.estimatedMinutes?.trim() ? Number(values.estimatedMinutes) : null;

    const schedulePayload = values.isAllDay
      ? {
          isAllDay: true,
          startDate: values.startDate?.trim() || null,
          dueDate: values.dueDate?.trim() || null,
          startsAt: null,
          endsAt: null,
          timezone: null,
        }
      : {
          isAllDay: false,
          startDate: null,
          dueDate: null,
          startsAt: values.startsAt ? new Date(values.startsAt).toISOString() : null,
          endsAt: values.endsAt ? new Date(values.endsAt).toISOString() : null,
          timezone: values.timezone?.trim() || "UTC",
        };

    if (isEditing && task) {
      await updateMutation.mutateAsync({
        taskId: task.id,
        input: {
          title: values.title,
          description: values.description?.trim() || null,
          status: values.status,
          priority: values.priority,
          visibility: values.visibility,
          estimatedMinutes: estimated,
          ...schedulePayload,
          version: task.version,
        },
      });
      onOpenChange(false);
      return;
    }

    await createMutation.mutateAsync({
      title: values.title,
      description: values.description?.trim() || null,
      status: values.status,
      priority: values.priority,
      visibility: values.visibility,
      estimatedMinutes: estimated,
      ...schedulePayload,
      primaryAssigneeMemberId:
        canAssign && values.primaryAssigneeMemberId ? values.primaryAssigneeMemberId : undefined,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Task" : "Create Task"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update task details, status, priority, or schedule."
              : "Create a new task and optionally schedule it on the calendar."}
          </DialogDescription>
        </DialogHeader>

        <FormWrapper methods={methods} onSubmit={onSubmit} className="space-y-4">
          <ControlledInput
            name="title"
            label="Title"
            placeholder="Prepare monthly compliance report"
            required
          />

          <ControlledTextarea
            name="description"
            label="Description"
            placeholder="Add context, links, or acceptance criteria…"
            rows={3}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <ControlledSelect
              name="status"
              label="Status"
              options={TASK_STATUSES.map((s) => ({ value: s, label: TASK_STATUS_META[s].label }))}
              returnPrimitiveValue
            />
            <ControlledSelect
              name="priority"
              label="Priority"
              options={TASK_PRIORITIES.map((p) => ({
                value: p,
                label: TASK_PRIORITY_META[p].label,
              }))}
              returnPrimitiveValue
            />
            <ControlledSelect
              name="visibility"
              label="Visibility"
              options={visibilityOptions}
              returnPrimitiveValue
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">All-day task</p>
              <p className="text-muted-foreground text-xs">
                Toggle off to schedule specific start and end times.
              </p>
            </div>
            <ControlledSwitch name="isAllDay" />
          </div>

          {isAllDay ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Controller
                control={methods.control}
                name="startDate"
                render={({ field, fieldState }) => (
                  <TaskDatePicker
                    label="Start date"
                    value={field.value}
                    onChange={field.onChange}
                    error={fieldState.error?.message}
                  />
                )}
              />
              <Controller
                control={methods.control}
                name="dueDate"
                render={({ field, fieldState }) => (
                  <TaskDatePicker
                    label="Due date"
                    value={field.value}
                    onChange={field.onChange}
                    error={fieldState.error?.message}
                  />
                )}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Controller
                control={methods.control}
                name="startsAt"
                render={({ field, fieldState }) => (
                  <TaskDatePicker
                    label="Start time"
                    value={field.value}
                    onChange={field.onChange}
                    includeTime
                    required
                    error={fieldState.error?.message}
                  />
                )}
              />
              <Controller
                control={methods.control}
                name="endsAt"
                render={({ field, fieldState }) => (
                  <TaskDatePicker
                    label="End time"
                    value={field.value}
                    onChange={field.onChange}
                    includeTime
                    error={fieldState.error?.message}
                  />
                )}
              />
              <ControlledInput
                name="timezone"
                label="Timezone"
                placeholder="Asia/Kolkata"
                required
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ControlledInput
              name="estimatedMinutes"
              label="Estimated minutes"
              type="number"
              placeholder="60"
            />
            {!isEditing && canAssign && assigneeOptions.length > 0 ? (
              <ControlledSelect
                name="primaryAssigneeMemberId"
                label="Primary assignee"
                placeholder="Unassigned"
                options={assigneeOptions.map((a) => ({ value: a.id, label: a.label }))}
                returnPrimitiveValue
              />
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <SubmitButton pending={pending}>
              {isEditing ? "Save changes" : "Create task"}
            </SubmitButton>
          </DialogFooter>
        </FormWrapper>
      </DialogContent>
    </Dialog>
  );
}
