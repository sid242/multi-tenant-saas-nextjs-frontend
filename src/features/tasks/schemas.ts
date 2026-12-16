import { z } from "zod";

import { TASK_ASSIGNMENT_ROLES, TASK_PRIORITIES, TASK_STATUSES } from "./constants";

export const taskStatusSchema = z.enum(TASK_STATUSES);
export const taskPrioritySchema = z.enum(TASK_PRIORITIES);
export const taskAssignmentRoleSchema = z.enum(TASK_ASSIGNMENT_ROLES);

export interface TaskAssignee {
  memberId: string;
  role: string;
  name?: string;
  email?: string;
}

export interface TaskRecord {
  id: string;
  tenantId?: string;
  title: string;
  description?: string | null;
  status: (typeof TASK_STATUSES)[number];
  priority: (typeof TASK_PRIORITIES)[number];
  visibility: string;
  departmentId?: string | null;
  departmentName?: string | null;
  isAllDay: boolean;
  startDate?: string | null;
  dueDate?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  timezone?: string | null;
  estimatedMinutes?: number | null;
  createdByMemberId?: string;
  createdByStaffId?: string;
  completedAt?: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  assignees: TaskAssignee[];
}

export interface TaskCommentRecord {
  id: string;
  taskId: string;
  authorMemberId?: string;
  authorStaffId?: string;
  authorName?: string;
  authorEmail?: string;
  body: string;
  editedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskActivityRecord {
  id: string;
  taskId: string;
  actorType: "USER" | "STAFF" | "SYSTEM";
  actorName?: string;
  actorEmail?: string;
  eventType: string;
  oldValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  createdAt: string;
}

export interface TaskSummary {
  totalActive: number;
  dueToday: number;
  overdue: number;
  inProgress: number;
  completedThisWeek: number;
}

export interface TaskCalendarEvent {
  id: string;
  title: string;
  start: string;
  end?: string;
  allDay: boolean;
  extendedProps: {
    taskId: string;
    status: (typeof TASK_STATUSES)[number];
    priority: (typeof TASK_PRIORITIES)[number];
    assignees: TaskAssignee[];
    isOverdue: boolean;
    version: number;
  };
}

export interface TaskCalendarResponse {
  events: TaskCalendarEvent[];
  truncated: boolean;
}

export interface TaskListFilters {
  search?: string;
  status?: string;
  priority?: string;
  visibility?: string;
  departmentId?: string;
  assigneeId?: string;
  createdBy?: string;
  dueFrom?: string;
  dueTo?: string;
  overdue?: boolean;
  sortBy?: "createdAt" | "updatedAt" | "dueDate" | "priority" | "status" | "title";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export const taskFormSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(200, "Max 200 characters"),
    description: z.string().max(20_000).optional(),
    status: taskStatusSchema,
    priority: taskPrioritySchema,
    visibility: z.enum(["PERSONAL", "DEPARTMENT", "WORKSPACE", "PLATFORM"]),
    departmentId: z.string().optional(),
    isAllDay: z.boolean(),
    startDate: z.string().optional(),
    dueDate: z.string().optional(),
    startsAt: z.string().optional(),
    endsAt: z.string().optional(),
    timezone: z.string().optional(),
    estimatedMinutes: z.string().optional(),
    primaryAssigneeMemberId: z.string().optional(),
    collaboratorMemberIds: z.array(z.string().uuid()).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.visibility === "DEPARTMENT" && !val.departmentId?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["departmentId"],
        message: "Select a department for department-visible tasks",
      });
    }
    if (val.isAllDay) {
      if (val.startDate && val.dueDate && val.dueDate < val.startDate) {
        ctx.addIssue({
          code: "custom",
          path: ["dueDate"],
          message: "Due date cannot precede start date",
        });
      }
    } else {
      if (!val.startsAt) {
        ctx.addIssue({
          code: "custom",
          path: ["startsAt"],
          message: "Start date & time is required for timed tasks",
        });
      }
      if (!val.timezone?.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["timezone"],
          message: "Timezone is required for timed tasks",
        });
      }
      if (val.startsAt && val.endsAt && new Date(val.endsAt) < new Date(val.startsAt)) {
        ctx.addIssue({
          code: "custom",
          path: ["endsAt"],
          message: "End time cannot precede start time",
        });
      }
    }
  });

export type TaskFormValues = z.infer<typeof taskFormSchema>;

export interface TaskLabelRecord {
  id: string;
  name: string;
  color: string | null;
  createdAt?: string;
}

export interface TaskChecklistItemRecord {
  id: string;
  taskId: string;
  title: string;
  isCompleted: boolean;
  position: number;
  completedByMemberId?: string | null;
  completedAt?: string | null;
  createdAt: string;
}

export interface TaskReminderRecord {
  id: string;
  taskId: string;
  recipientMemberId: string;
  remindAt: string;
  channel: "IN_APP" | "EMAIL";
  status: "PENDING" | "PROCESSING" | "SENT" | "FAILED" | "CANCELLED";
  sentAt?: string | null;
  cancelledAt?: string | null;
  createdAt: string;
}

export interface TaskWatcherRecord {
  id: string;
  taskId: string;
  memberId: string;
  addedByMemberId: string;
  createdAt: string;
}

export interface TaskAttachmentRecord {
  id: string;
  taskId: string;
  uploadedByMemberId: string;
  fileId?: string | null;
  fileName: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
}
