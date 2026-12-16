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
import { Label } from "@/components/ui/label";
import { Typography } from "@/components/ui/typography";
import { VirtualizedSelect } from "@/components/ui/virtualized-select";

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

export interface DepartmentOption {
  id: string;
  name: string;
  code?: string | null;
}

interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskApi: TaskApi;
  scopeId: string;
  task?: TaskRecord | null;
  defaultDate?: string | null;
  assigneeOptions?: AssigneeOption[];
  departmentOptions?: DepartmentOption[];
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
  departmentOptions = [],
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
      departmentId: "",
      isAllDay: true,
      startDate: defaultDate ?? "",
      dueDate: defaultDate ?? "",
      startsAt: "",
      endsAt: "",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      estimatedMinutes: "",
      primaryAssigneeMemberId: "",
      collaboratorMemberIds: [],
    },
  });

  useEffect(() => {
    if (!open) return;
    if (task) {
      const primary = task.assignees?.find((a) => a.role === "PRIMARY");
      const collaborators =
        task.assignees?.filter((a) => a.role === "COLLABORATOR").map((a) => a.memberId) ?? [];
      methods.reset({
        title: task.title,
        description: task.description ?? "",
        status: task.status,
        priority: task.priority,
        visibility: task.visibility as TaskFormValues["visibility"],
        departmentId: task.departmentId ?? "",
        isAllDay: task.isAllDay,
        startDate: task.startDate ?? "",
        dueDate: task.dueDate ?? "",
        startsAt: toDatetimeLocalValue(task.startsAt),
        endsAt: toDatetimeLocalValue(task.endsAt),
        timezone: task.timezone ?? (Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"),
        estimatedMinutes: task.estimatedMinutes != null ? String(task.estimatedMinutes) : "",
        primaryAssigneeMemberId: primary?.memberId ?? "",
        collaboratorMemberIds: collaborators,
      });
    } else {
      methods.reset({
        title: "",
        description: "",
        status: "TODO",
        priority: "MEDIUM",
        visibility: defaultVisibility,
        departmentId: "",
        isAllDay: true,
        startDate: defaultDate ?? "",
        dueDate: defaultDate ?? "",
        startsAt: "",
        endsAt: "",
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
        estimatedMinutes: "",
        primaryAssigneeMemberId: "",
        collaboratorMemberIds: [],
      });
    }
  }, [open, task, defaultDate, defaultVisibility, methods]);

  const isAllDay = useWatch({ control: methods.control, name: "isAllDay" });
  const visibility = useWatch({ control: methods.control, name: "visibility" });
  const primaryAssigneeId = useWatch({
    control: methods.control,
    name: "primaryAssigneeMemberId",
  });
  const pending = createMutation.isPending || updateMutation.isPending;

  const collaboratorOptions = assigneeOptions
    .filter((a) => a.id !== primaryAssigneeId)
    .map((a) => ({ value: a.id, label: a.label }));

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
          departmentId:
            values.visibility === "DEPARTMENT" ? values.departmentId?.trim() || null : null,
          estimatedMinutes: estimated,
          ...schedulePayload,
          version: task.version,
        },
      });
      onOpenChange(false);
      return;
    }

    const collaborators = (values.collaboratorMemberIds ?? []).filter(
      (id) => id !== values.primaryAssigneeMemberId,
    );

    await createMutation.mutateAsync({
      title: values.title,
      description: values.description?.trim() || null,
      status: values.status,
      priority: values.priority,
      visibility: values.visibility,
      departmentId: values.visibility === "DEPARTMENT" ? values.departmentId?.trim() || null : null,
      estimatedMinutes: estimated,
      ...schedulePayload,
      primaryAssigneeMemberId:
        canAssign && values.primaryAssigneeMemberId ? values.primaryAssigneeMemberId : undefined,
      collaboratorMemberIds: canAssign && collaborators.length > 0 ? collaborators : undefined,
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

          {taskApi.scope === "tenant" && visibility === "DEPARTMENT" ? (
            <ControlledSelect
              name="departmentId"
              label="Team / Department"
              placeholder={
                departmentOptions.length > 0 ? "Select department" : "No departments available"
              }
              required
              options={departmentOptions.map((d) => ({
                value: d.id,
                label: d.code ? `${d.name} (${d.code})` : d.name,
              }))}
              returnPrimitiveValue
            />
          ) : null}

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <Typography variant="small">All-day task</Typography>
              <Typography variant="help" className="block">
                Toggle off to schedule specific start and end times.
              </Typography>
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
                options={[
                  { value: "", label: "Unassigned" },
                  ...assigneeOptions.map((a) => ({ value: a.id, label: a.label })),
                ]}
                returnPrimitiveValue
              />
            ) : null}
          </div>

          {!isEditing && canAssign && collaboratorOptions.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <Label>Team Collaborators</Label>
              <Controller
                control={methods.control}
                name="collaboratorMemberIds"
                render={({ field }) => (
                  <VirtualizedSelect<string>
                    isMultiSelect
                    maxTagCount="responsive"
                    options={collaboratorOptions}
                    value={field.value ?? []}
                    placeholder="Select team collaborators…"
                    searchPlaceholder="Search members…"
                    onValueChange={(opt) => {
                      const list = Array.isArray(opt) ? opt : opt ? [opt] : [];
                      field.onChange(list.map((o) => String(o.value)));
                    }}
                  />
                )}
              />
            </div>
          ) : null}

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
