"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getErrorMessage, isApiError } from "@/lib/api/errors";

import type {
  CreateTaskPayload,
  TaskApi,
  UpdateTaskPayload,
  UpdateTaskSchedulePayload,
} from "./api";
import type { TaskStatus } from "./constants";
import type { TaskCalendarResponse, TaskListFilters } from "./schemas";

export function taskKeys(scope: "tenant" | "platform", scopeId: string) {
  const root = scope === "platform" ? (["platform"] as const) : (["tenant", scopeId] as const);
  return {
    all: [...root, "tasks"] as const,
    list: (filters?: TaskListFilters) => [...root, "tasks", filters ?? {}] as const,
    detail: (taskId: string) => [...root, "task", taskId] as const,
    summary: () => [...root, "task-summary"] as const,
    formOptions: () => [...root, "task-form-options"] as const,
    calendar: (range: { start: string; end: string }, filters?: Record<string, unknown>) =>
      [...root, "task-calendar", range, filters ?? {}] as const,
    comments: (taskId: string) => [...root, "task", taskId, "comments"] as const,
    activity: (taskId: string) => [...root, "task", taskId, "activity"] as const,
    labels: () => [...root, "task-labels"] as const,
    taskLabels: (taskId: string) => [...root, "task", taskId, "labels"] as const,
    checklist: (taskId: string) => [...root, "task", taskId, "checklist"] as const,
    reminders: (taskId: string) => [...root, "task", taskId, "reminders"] as const,
    watchers: (taskId: string) => [...root, "task", taskId, "watchers"] as const,
    attachments: (taskId: string) => [...root, "task", taskId, "attachments"] as const,
  };
}

export function useTasks(
  taskApi: TaskApi,
  scopeId: string,
  filters?: TaskListFilters,
  enabled = true,
) {
  const keys = taskKeys(taskApi.scope, scopeId);
  return useQuery({
    queryKey: keys.list(filters),
    queryFn: ({ signal }) => taskApi.listTasks(filters, signal),
    enabled,
  });
}

export function useTask(taskApi: TaskApi, scopeId: string, taskId: string | null) {
  const keys = taskKeys(taskApi.scope, scopeId);
  return useQuery({
    queryKey: keys.detail(taskId ?? ""),
    queryFn: ({ signal }) => taskApi.getTask(taskId!, signal),
    enabled: Boolean(taskId),
  });
}

export function useTaskSummary(taskApi: TaskApi, scopeId: string, enabled = true) {
  const keys = taskKeys(taskApi.scope, scopeId);
  return useQuery({
    queryKey: keys.summary(),
    queryFn: ({ signal }) => taskApi.getSummary(signal),
    enabled,
  });
}

export function useTaskFormOptions(taskApi: TaskApi, scopeId: string, enabled = true) {
  const keys = taskKeys(taskApi.scope, scopeId);
  return useQuery({
    queryKey: keys.formOptions(),
    queryFn: ({ signal }) => {
      if (!taskApi.getFormOptions) {
        return Promise.resolve({ departments: [], members: [] });
      }
      return taskApi.getFormOptions(signal);
    },
    enabled:
      Boolean(scopeId) && taskApi.scope === "tenant" && Boolean(taskApi.getFormOptions) && enabled,
    staleTime: 60 * 1000,
  });
}

export function useTaskCalendar(
  taskApi: TaskApi,
  scopeId: string,
  params: {
    start: string;
    end: string;
    status?: string;
    priority?: string;
    departmentId?: string;
    assigneeId?: string;
  } | null,
) {
  const keys = taskKeys(taskApi.scope, scopeId);
  return useQuery({
    queryKey: keys.calendar(
      { start: params?.start ?? "", end: params?.end ?? "" },
      {
        status: params?.status,
        priority: params?.priority,
        departmentId: params?.departmentId,
        assigneeId: params?.assigneeId,
      },
    ),
    queryFn: ({ signal }) => taskApi.getCalendar(params!, signal),
    enabled: Boolean(params?.start && params?.end),
  });
}

export function useTaskComments(taskApi: TaskApi, scopeId: string, taskId: string | null) {
  const keys = taskKeys(taskApi.scope, scopeId);
  return useQuery({
    queryKey: keys.comments(taskId ?? ""),
    queryFn: ({ signal }) => taskApi.listComments(taskId!, signal),
    enabled: Boolean(taskId),
  });
}

export function useTaskActivity(taskApi: TaskApi, scopeId: string, taskId: string | null) {
  const keys = taskKeys(taskApi.scope, scopeId);
  return useQuery({
    queryKey: keys.activity(taskId ?? ""),
    queryFn: ({ signal }) => taskApi.listActivity(taskId!, signal),
    enabled: Boolean(taskId),
  });
}

function invalidateTaskScope(
  queryClient: ReturnType<typeof useQueryClient>,
  scope: "tenant" | "platform",
  scopeId: string,
  taskId?: string,
) {
  const root = scope === "platform" ? ["platform"] : ["tenant", scopeId];
  void queryClient.invalidateQueries({ queryKey: [...root, "tasks"] });
  void queryClient.invalidateQueries({ queryKey: [...root, "task-summary"] });
  void queryClient.invalidateQueries({ queryKey: [...root, "task-calendar"] });
  if (taskId) {
    void queryClient.invalidateQueries({ queryKey: [...root, "task", taskId] });
  }
}

export function useCreateTask(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTaskPayload) => taskApi.createTask(input),
    onSuccess: () => {
      invalidateTaskScope(queryClient, taskApi.scope, scopeId);
      toast.success("Task created");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUpdateTask(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, input }: { taskId: string; input: UpdateTaskPayload }) =>
      taskApi.updateTask(taskId, input),
    onSuccess: (updated) => {
      invalidateTaskScope(queryClient, taskApi.scope, scopeId, updated.id);
      toast.success("Task updated");
    },
    onError: (err, vars) => {
      if (isApiError(err, 409)) {
        invalidateTaskScope(queryClient, taskApi.scope, scopeId, vars.taskId);
      }
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateTaskStatus(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      taskId,
      status,
      version,
    }: {
      taskId: string;
      status: TaskStatus;
      version: number;
    }) => taskApi.updateStatus(taskId, status, version),
    onSuccess: (updated) => {
      queryClient.setQueryData(taskKeys(taskApi.scope, scopeId).detail(updated.id), updated);
      invalidateTaskScope(queryClient, taskApi.scope, scopeId, updated.id);
    },
    onError: (err, vars) => {
      if (isApiError(err, 409)) {
        invalidateTaskScope(queryClient, taskApi.scope, scopeId, vars.taskId);
      }
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateTaskSchedule(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  const root = taskApi.scope === "platform" ? ["platform"] : ["tenant", scopeId];

  return useMutation({
    mutationFn: ({ taskId, input }: { taskId: string; input: UpdateTaskSchedulePayload }) =>
      taskApi.updateSchedule(taskId, input),
    onMutate: async ({ taskId, input }) => {
      await queryClient.cancelQueries({ queryKey: [...root, "task-calendar"] });
      const previous = queryClient.getQueriesData<TaskCalendarResponse>({
        queryKey: [...root, "task-calendar"],
      });
      queryClient.setQueriesData<TaskCalendarResponse>(
        { queryKey: [...root, "task-calendar"] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            events: old.events.map((ev) => {
              if (ev.id !== taskId) return ev;
              if (input.isAllDay === false && input.startsAt) {
                return {
                  ...ev,
                  allDay: false,
                  start: input.startsAt,
                  end: input.endsAt ?? undefined,
                };
              }
              if (input.startDate || input.dueDate) {
                return {
                  ...ev,
                  allDay: true,
                  start: input.startDate ?? input.dueDate ?? ev.start,
                };
              }
              return ev;
            }),
          };
        },
      );
      return { previous };
    },
    onError: (err, vars, ctx) => {
      if (ctx?.previous) {
        for (const [key, data] of ctx.previous) {
          queryClient.setQueryData(key, data);
        }
      }
      if (isApiError(err, 409)) {
        invalidateTaskScope(queryClient, taskApi.scope, scopeId, vars.taskId);
      }
      toast.error(getErrorMessage(err) || "Failed to reschedule task");
    },
    onSettled: (_data, _err, vars) => {
      invalidateTaskScope(queryClient, taskApi.scope, scopeId, vars.taskId);
    },
  });
}

export function useDeleteTask(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => taskApi.deleteTask(taskId),
    onSuccess: () => {
      invalidateTaskScope(queryClient, taskApi.scope, scopeId);
      toast.success("Task deleted");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useDuplicateTask(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => taskApi.duplicateTask(taskId),
    onSuccess: () => {
      invalidateTaskScope(queryClient, taskApi.scope, scopeId);
      toast.success("Task duplicated");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useAssignTask(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      taskId,
      memberId,
      role,
    }: {
      taskId: string;
      memberId: string;
      role?: "PRIMARY" | "COLLABORATOR";
    }) => taskApi.assignTask(taskId, memberId, role),
    onSuccess: (res) => {
      invalidateTaskScope(queryClient, taskApi.scope, scopeId, res.taskId);
      toast.success("Assignee updated");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUnassignTask(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, memberId }: { taskId: string; memberId: string }) =>
      taskApi.unassignTask(taskId, memberId),
    onSuccess: (res) => {
      invalidateTaskScope(queryClient, taskApi.scope, scopeId, res.taskId);
      toast.success("Assignee removed");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

function reportBulkTaskResults(
  results: Array<{ taskId: string; success: boolean; error?: string }>,
  pastVerb: string,
  failureFallback: string,
) {
  const succeeded = results.filter((r) => r.success).length;
  const failed = results.length - succeeded;
  if (failed === 0) {
    toast.success(`${pastVerb} ${succeeded} ${succeeded === 1 ? "task" : "tasks"}`);
  } else if (succeeded > 0) {
    toast.warning(`${pastVerb} ${succeeded} tasks; ${failed} could not be processed`);
  } else {
    toast.error(results[0]?.error ?? failureFallback);
  }
}

export function useBulkUpdateTaskStatus(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      items,
      status,
    }: {
      items: Array<{ taskId: string; version: number }>;
      status: TaskStatus;
    }) => taskApi.bulkUpdateStatus(items, status),
    onSuccess: ({ results }) => {
      invalidateTaskScope(queryClient, taskApi.scope, scopeId);
      reportBulkTaskResults(results, "Updated", "No selected tasks could be updated");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useBulkAssignTasks(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      taskIds,
      memberId,
      role,
    }: {
      taskIds: string[];
      memberId: string;
      role?: "PRIMARY" | "COLLABORATOR";
    }) => taskApi.bulkAssign(taskIds, memberId, role),
    onSuccess: ({ results }) => {
      invalidateTaskScope(queryClient, taskApi.scope, scopeId);
      reportBulkTaskResults(results, "Assigned", "No selected tasks could be assigned");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useBulkDeleteTasks(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taskIds: string[]) => taskApi.bulkDelete(taskIds),
    onSuccess: ({ results }) => {
      invalidateTaskScope(queryClient, taskApi.scope, scopeId);
      reportBulkTaskResults(results, "Deleted", "No selected tasks could be deleted");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useAddTaskComment(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, body }: { taskId: string; body: string }) =>
      taskApi.addComment(taskId, body),
    onSuccess: (_data, vars) => {
      invalidateTaskScope(queryClient, taskApi.scope, scopeId, vars.taskId);
      toast.success("Comment added");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useDeleteTaskComment(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, commentId }: { taskId: string; commentId: string }) =>
      taskApi.deleteComment(taskId, commentId),
    onSuccess: (_data, vars) => {
      invalidateTaskScope(queryClient, taskApi.scope, scopeId, vars.taskId);
      toast.success("Comment deleted");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

// v1.1 Hooks (Tenant-scoped)
export function useLabels(taskApi: TaskApi, scopeId: string, enabled = true) {
  const keys = taskKeys(taskApi.scope, scopeId);
  return useQuery({
    queryKey: keys.labels(),
    queryFn: ({ signal }) => taskApi.listLabels(signal),
    enabled: enabled && taskApi.scope === "tenant",
  });
}

export function useCreateLabel(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  const keys = taskKeys(taskApi.scope, scopeId);
  return useMutation({
    mutationFn: ({ name, color }: { name: string; color?: string }) =>
      taskApi.createLabel(name, color),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.labels() });
      toast.success("Label created");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useTaskLabels(taskApi: TaskApi, scopeId: string, taskId: string | null) {
  const keys = taskKeys(taskApi.scope, scopeId);
  return useQuery({
    queryKey: keys.taskLabels(taskId ?? ""),
    queryFn: ({ signal }) => taskApi.listTaskLabels(taskId!, signal),
    enabled: taskApi.scope === "tenant" && Boolean(taskId),
  });
}

export function useAssignTaskLabel(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  const keys = taskKeys(taskApi.scope, scopeId);
  return useMutation({
    mutationFn: ({ taskId, labelId }: { taskId: string; labelId: string }) =>
      taskApi.assignLabel(taskId, labelId),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: keys.taskLabels(vars.taskId) });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUnassignTaskLabel(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  const keys = taskKeys(taskApi.scope, scopeId);
  return useMutation({
    mutationFn: ({ taskId, labelId }: { taskId: string; labelId: string }) =>
      taskApi.unassignLabel(taskId, labelId),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: keys.taskLabels(vars.taskId) });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useTaskChecklist(taskApi: TaskApi, scopeId: string, taskId: string | null) {
  const keys = taskKeys(taskApi.scope, scopeId);
  return useQuery({
    queryKey: keys.checklist(taskId ?? ""),
    queryFn: ({ signal }) => taskApi.listChecklist(taskId!, signal),
    enabled: taskApi.scope === "tenant" && Boolean(taskId),
  });
}

export function useAddChecklistItem(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  const keys = taskKeys(taskApi.scope, scopeId);
  return useMutation({
    mutationFn: ({ taskId, title }: { taskId: string; title: string }) =>
      taskApi.addChecklistItem(taskId, title),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: keys.checklist(vars.taskId) });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUpdateChecklistItem(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  const keys = taskKeys(taskApi.scope, scopeId);
  return useMutation({
    mutationFn: ({
      taskId,
      itemId,
      input,
    }: {
      taskId: string;
      itemId: string;
      input: { title?: string; isCompleted?: boolean };
    }) => taskApi.updateChecklistItem(taskId, itemId, input),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: keys.checklist(vars.taskId) });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useDeleteChecklistItem(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  const keys = taskKeys(taskApi.scope, scopeId);
  return useMutation({
    mutationFn: ({ taskId, itemId }: { taskId: string; itemId: string }) =>
      taskApi.deleteChecklistItem(taskId, itemId),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: keys.checklist(vars.taskId) });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useTaskReminders(taskApi: TaskApi, scopeId: string, taskId: string | null) {
  const keys = taskKeys(taskApi.scope, scopeId);
  return useQuery({
    queryKey: keys.reminders(taskId ?? ""),
    queryFn: ({ signal }) => taskApi.listReminders(taskId!, signal),
    enabled: taskApi.scope === "tenant" && Boolean(taskId),
  });
}

export function useCreateTaskReminder(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  const keys = taskKeys(taskApi.scope, scopeId);
  return useMutation({
    mutationFn: ({
      taskId,
      input,
    }: {
      taskId: string;
      input: { remindAt: string; channel: "IN_APP" | "EMAIL" };
    }) => taskApi.createReminder(taskId, input),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: keys.reminders(vars.taskId) });
      toast.success("Reminder scheduled");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useCancelTaskReminder(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  const keys = taskKeys(taskApi.scope, scopeId);
  return useMutation({
    mutationFn: ({ taskId, reminderId }: { taskId: string; reminderId: string }) =>
      taskApi.cancelReminder(taskId, reminderId),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: keys.reminders(vars.taskId) });
      toast.success("Reminder cancelled");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useTaskWatchers(taskApi: TaskApi, scopeId: string, taskId: string | null) {
  const keys = taskKeys(taskApi.scope, scopeId);
  return useQuery({
    queryKey: keys.watchers(taskId ?? ""),
    queryFn: ({ signal }) => taskApi.listWatchers(taskId!, signal),
    enabled: taskApi.scope === "tenant" && Boolean(taskId),
  });
}

export function useAddTaskWatcher(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  const keys = taskKeys(taskApi.scope, scopeId);
  return useMutation({
    mutationFn: ({ taskId, memberId }: { taskId: string; memberId: string }) =>
      taskApi.addWatcher(taskId, memberId),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: keys.watchers(vars.taskId) });
      toast.success("Watcher added");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useRemoveTaskWatcher(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  const keys = taskKeys(taskApi.scope, scopeId);
  return useMutation({
    mutationFn: ({ taskId, memberId }: { taskId: string; memberId: string }) =>
      taskApi.removeWatcher(taskId, memberId),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: keys.watchers(vars.taskId) });
      toast.success("Watcher removed");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useTaskAttachments(taskApi: TaskApi, scopeId: string, taskId: string | null) {
  const keys = taskKeys(taskApi.scope, scopeId);
  return useQuery({
    queryKey: keys.attachments(taskId ?? ""),
    queryFn: ({ signal }) => taskApi.listAttachments(taskId!, signal),
    enabled: taskApi.scope === "tenant" && Boolean(taskId),
  });
}

export function useAddTaskAttachment(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  const keys = taskKeys(taskApi.scope, scopeId);
  return useMutation({
    mutationFn: ({
      taskId,
      input,
    }: {
      taskId: string;
      input: { fileId?: string | null; fileName: string; mimeType: string; fileSize: number };
    }) => taskApi.addAttachment(taskId, input),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: keys.attachments(vars.taskId) });
      void queryClient.invalidateQueries({ queryKey: keys.activity(vars.taskId) });
      toast.success("Attachment added");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useDeleteTaskAttachment(taskApi: TaskApi, scopeId: string) {
  const queryClient = useQueryClient();
  const keys = taskKeys(taskApi.scope, scopeId);
  return useMutation({
    mutationFn: ({ taskId, attachmentId }: { taskId: string; attachmentId: string }) =>
      taskApi.deleteAttachment(taskId, attachmentId),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: keys.attachments(vars.taskId) });
      toast.success("Attachment removed");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
