import { api, http } from "@/lib/api/http";
import { buildQueryString } from "@/lib/utils";

import type { TaskStatus } from "./constants";
import type {
  TaskActivityRecord,
  TaskAssignee,
  TaskAttachmentRecord,
  TaskCalendarResponse,
  TaskChecklistItemRecord,
  TaskCommentRecord,
  TaskLabelRecord,
  TaskListFilters,
  TaskRecord,
  TaskReminderRecord,
  TaskSummary,
  TaskWatcherRecord,
} from "./schemas";

export interface TaskListResponse {
  items: TaskRecord[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface CreateTaskPayload {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: string;
  visibility?: string;
  departmentId?: string | null;
  isAllDay: boolean;
  startDate?: string | null;
  dueDate?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  timezone?: string | null;
  estimatedMinutes?: number | null;
  primaryAssigneeMemberId?: string | null;
  collaboratorMemberIds?: string[];
}

export interface TaskFormDepartmentOption {
  id: string;
  name: string;
  code: string | null;
}

export interface TaskFormMemberOption {
  id: string;
  userId: string;
  name: string | null;
  email: string;
  departmentId: string | null;
  jobTitle: string | null;
}

export interface TaskFormOptions {
  departments: TaskFormDepartmentOption[];
  members: TaskFormMemberOption[];
}

export interface UpdateTaskPayload extends Partial<CreateTaskPayload> {
  version: number;
}

export interface UpdateTaskSchedulePayload {
  isAllDay?: boolean;
  startDate?: string | null;
  dueDate?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  timezone?: string | null;
  version: number;
}

export interface TaskApi {
  scope: "tenant" | "platform";
  listTasks: (filters?: TaskListFilters, signal?: AbortSignal) => Promise<TaskListResponse>;
  getSummary: (signal?: AbortSignal) => Promise<TaskSummary>;
  getCalendar: (
    params: {
      start: string;
      end: string;
      status?: string;
      priority?: string;
      departmentId?: string;
      assigneeId?: string;
    },
    signal?: AbortSignal,
  ) => Promise<TaskCalendarResponse>;
  getFormOptions?: (signal?: AbortSignal) => Promise<TaskFormOptions>;
  getTask: (taskId: string, signal?: AbortSignal) => Promise<TaskRecord>;
  createTask: (input: CreateTaskPayload) => Promise<TaskRecord>;
  updateTask: (taskId: string, input: UpdateTaskPayload) => Promise<TaskRecord>;
  deleteTask: (taskId: string) => Promise<{ deleted: boolean; id: string }>;
  duplicateTask: (taskId: string) => Promise<TaskRecord>;
  updateStatus: (taskId: string, status: TaskStatus, version: number) => Promise<TaskRecord>;
  updateSchedule: (taskId: string, input: UpdateTaskSchedulePayload) => Promise<TaskRecord>;
  assignTask: (
    taskId: string,
    memberId: string,
    role?: "PRIMARY" | "COLLABORATOR",
  ) => Promise<{ taskId: string; assignees: TaskAssignee[] }>;
  unassignTask: (
    taskId: string,
    memberId: string,
  ) => Promise<{ taskId: string; assignees: TaskAssignee[] }>;
  bulkUpdateStatus: (
    items: Array<{ taskId: string; version: number }>,
    status: TaskStatus,
  ) => Promise<{ results: Array<{ taskId: string; success: boolean; error?: string }> }>;
  bulkAssign: (
    taskIds: string[],
    memberId: string,
    role?: "PRIMARY" | "COLLABORATOR",
  ) => Promise<{ results: Array<{ taskId: string; success: boolean; error?: string }> }>;
  bulkDelete: (
    taskIds: string[],
  ) => Promise<{ results: Array<{ taskId: string; success: boolean; error?: string }> }>;
  listComments: (taskId: string, signal?: AbortSignal) => Promise<TaskCommentRecord[]>;
  addComment: (taskId: string, body: string) => Promise<TaskCommentRecord>;
  deleteComment: (taskId: string, commentId: string) => Promise<{ deleted: boolean; id: string }>;
  listActivity: (taskId: string, signal?: AbortSignal) => Promise<TaskActivityRecord[]>;
  // v1.1 tenant-scoped features
  listLabels: (signal?: AbortSignal) => Promise<TaskLabelRecord[]>;
  createLabel: (name: string, color?: string) => Promise<TaskLabelRecord>;
  listTaskLabels: (taskId: string, signal?: AbortSignal) => Promise<TaskLabelRecord[]>;
  assignLabel: (taskId: string, labelId: string) => Promise<TaskLabelRecord[]>;
  unassignLabel: (taskId: string, labelId: string) => Promise<TaskLabelRecord[]>;
  listChecklist: (taskId: string, signal?: AbortSignal) => Promise<TaskChecklistItemRecord[]>;
  addChecklistItem: (taskId: string, title: string) => Promise<TaskChecklistItemRecord>;
  updateChecklistItem: (
    taskId: string,
    itemId: string,
    input: { title?: string; isCompleted?: boolean },
  ) => Promise<TaskChecklistItemRecord>;
  deleteChecklistItem: (
    taskId: string,
    itemId: string,
  ) => Promise<{ deleted: boolean; id: string }>;
  listReminders: (taskId: string, signal?: AbortSignal) => Promise<TaskReminderRecord[]>;
  createReminder: (
    taskId: string,
    input: { remindAt: string; channel: "IN_APP" | "EMAIL" },
  ) => Promise<TaskReminderRecord>;
  cancelReminder: (
    taskId: string,
    reminderId: string,
  ) => Promise<{ cancelled: boolean; id: string }>;
  listWatchers: (taskId: string, signal?: AbortSignal) => Promise<TaskWatcherRecord[]>;
  addWatcher: (taskId: string, memberId: string) => Promise<TaskWatcherRecord[]>;
  removeWatcher: (taskId: string, memberId: string) => Promise<TaskWatcherRecord[]>;
  listAttachments: (taskId: string, signal?: AbortSignal) => Promise<TaskAttachmentRecord[]>;
  addAttachment: (
    taskId: string,
    input: { fileId?: string | null; fileName: string; mimeType: string; fileSize: number },
  ) => Promise<TaskAttachmentRecord>;
  deleteAttachment: (
    taskId: string,
    attachmentId: string,
  ) => Promise<{ deleted: boolean; id: string }>;
}

export function createTaskApi(scope: "tenant" | "platform", basePath: string): TaskApi {
  return {
    scope,
    async listTasks(filters, signal) {
      const qs = buildQueryString({
        ...filters,
        overdue: filters?.overdue ? "true" : undefined,
      });
      const res = await http.get<{
        data: TaskRecord[];
        meta?: TaskListResponse["meta"];
      }>(`${basePath}${qs}`, { signal });
      const items = Array.isArray(res.data?.data) ? res.data.data : [];
      return {
        items,
        meta: res.data?.meta ?? {
          page: filters?.page ?? 1,
          limit: filters?.limit ?? 20,
          total: items.length,
          totalPages: 1,
        },
      };
    },
    getSummary: (signal) => api.get<TaskSummary>(`${basePath}/summary`, { signal }),
    getCalendar: (params, signal) => {
      const qs = buildQueryString(params);
      return api.get<TaskCalendarResponse>(`${basePath}/calendar${qs}`, { signal });
    },
    getFormOptions:
      scope === "tenant"
        ? (signal) => api.get<TaskFormOptions>(`${basePath}/form-options`, { signal })
        : undefined,
    getTask: (taskId, signal) => api.get<TaskRecord>(`${basePath}/${taskId}`, { signal }),
    createTask: (input) => api.post<TaskRecord>(basePath, input),
    updateTask: (taskId, input) => api.patch<TaskRecord>(`${basePath}/${taskId}`, input),
    deleteTask: (taskId) => api.delete<{ deleted: boolean; id: string }>(`${basePath}/${taskId}`),
    duplicateTask: (taskId) => api.post<TaskRecord>(`${basePath}/${taskId}/duplicate`, {}),
    updateStatus: (taskId, status, version) =>
      api.patch<TaskRecord>(`${basePath}/${taskId}/status`, { status, version }),
    updateSchedule: (taskId, input) =>
      api.patch<TaskRecord>(`${basePath}/${taskId}/schedule`, input),
    assignTask: (taskId, memberId, role = "PRIMARY") =>
      api.post<{ taskId: string; assignees: TaskAssignee[] }>(`${basePath}/${taskId}/assignees`, {
        memberId,
        role,
      }),
    unassignTask: (taskId, memberId) =>
      api.delete<{ taskId: string; assignees: TaskAssignee[] }>(
        `${basePath}/${taskId}/assignees/${memberId}`,
      ),
    bulkUpdateStatus: (items, status) =>
      api.post<{ results: Array<{ taskId: string; success: boolean; error?: string }> }>(
        `${basePath}/bulk/status`,
        { items, status },
      ),
    bulkAssign: (taskIds, memberId, role = "PRIMARY") =>
      api.post<{ results: Array<{ taskId: string; success: boolean; error?: string }> }>(
        `${basePath}/bulk/assign`,
        { taskIds, memberId, role },
      ),
    bulkDelete: (taskIds) =>
      api.post<{ results: Array<{ taskId: string; success: boolean; error?: string }> }>(
        `${basePath}/bulk/delete`,
        { taskIds },
      ),
    listComments: (taskId, signal) =>
      api.get<TaskCommentRecord[]>(`${basePath}/${taskId}/comments`, { signal }),
    addComment: (taskId, body) =>
      api.post<TaskCommentRecord>(`${basePath}/${taskId}/comments`, { body }),
    deleteComment: (taskId, commentId) =>
      api.delete<{ deleted: boolean; id: string }>(`${basePath}/${taskId}/comments/${commentId}`),
    listActivity: (taskId, signal) =>
      api.get<TaskActivityRecord[]>(`${basePath}/${taskId}/activity`, { signal }),
    listLabels: (signal) => api.get<TaskLabelRecord[]>(`${basePath}/labels`, { signal }),
    createLabel: (name, color) => api.post<TaskLabelRecord>(`${basePath}/labels`, { name, color }),
    listTaskLabels: (taskId, signal) =>
      api.get<TaskLabelRecord[]>(`${basePath}/${taskId}/labels`, { signal }),
    assignLabel: (taskId, labelId) =>
      api.post<TaskLabelRecord[]>(`${basePath}/${taskId}/labels/${labelId}`, {}),
    unassignLabel: (taskId, labelId) =>
      api.delete<TaskLabelRecord[]>(`${basePath}/${taskId}/labels/${labelId}`),
    listChecklist: (taskId, signal) =>
      api.get<TaskChecklistItemRecord[]>(`${basePath}/${taskId}/checklist`, { signal }),
    addChecklistItem: (taskId, title) =>
      api.post<TaskChecklistItemRecord>(`${basePath}/${taskId}/checklist`, { title }),
    updateChecklistItem: (taskId, itemId, input) =>
      api.patch<TaskChecklistItemRecord>(`${basePath}/${taskId}/checklist/${itemId}`, input),
    deleteChecklistItem: (taskId, itemId) =>
      api.delete<{ deleted: boolean; id: string }>(`${basePath}/${taskId}/checklist/${itemId}`),
    listReminders: (taskId, signal) =>
      api.get<TaskReminderRecord[]>(`${basePath}/${taskId}/reminders`, { signal }),
    createReminder: (taskId, input) =>
      api.post<TaskReminderRecord>(`${basePath}/${taskId}/reminders`, input),
    cancelReminder: (taskId, reminderId) =>
      api.delete<{ cancelled: boolean; id: string }>(
        `${basePath}/${taskId}/reminders/${reminderId}`,
      ),
    listWatchers: (taskId, signal) =>
      api.get<TaskWatcherRecord[]>(`${basePath}/${taskId}/watchers`, { signal }),
    addWatcher: (taskId, memberId) =>
      api.post<TaskWatcherRecord[]>(`${basePath}/${taskId}/watchers`, { memberId }),
    removeWatcher: (taskId, memberId) =>
      api.delete<TaskWatcherRecord[]>(`${basePath}/${taskId}/watchers/${memberId}`),
    listAttachments: (taskId, signal) =>
      api.get<TaskAttachmentRecord[]>(`${basePath}/${taskId}/attachments`, { signal }),
    addAttachment: (taskId, input) =>
      api.post<TaskAttachmentRecord>(`${basePath}/${taskId}/attachments`, input),
    deleteAttachment: (taskId, attachmentId) =>
      api.delete<{ deleted: boolean; id: string }>(
        `${basePath}/${taskId}/attachments/${attachmentId}`,
      ),
  };
}

export const tenantTaskApi = createTaskApi("tenant", "/tasks");
export const platformTaskApi = createTaskApi("platform", "/platform/tasks");
