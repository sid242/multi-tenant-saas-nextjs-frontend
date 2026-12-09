export const TASK_STATUSES = ["TODO", "IN_PROGRESS", "BLOCKED", "COMPLETED", "CANCELLED"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TENANT_TASK_VISIBILITIES = ["PERSONAL", "DEPARTMENT", "WORKSPACE"] as const;
export type TenantTaskVisibility = (typeof TENANT_TASK_VISIBILITIES)[number];

export const PLATFORM_TASK_VISIBILITIES = ["PERSONAL", "PLATFORM"] as const;
export type PlatformTaskVisibility = (typeof PLATFORM_TASK_VISIBILITIES)[number];

export type TaskVisibility = TenantTaskVisibility | PlatformTaskVisibility;

export const TASK_ASSIGNMENT_ROLES = ["PRIMARY", "COLLABORATOR"] as const;
export type TaskAssignmentRole = (typeof TASK_ASSIGNMENT_ROLES)[number];

export type SemanticTone = "neutral" | "info" | "warning" | "destructive" | "success";

export const TASK_STATUS_META: Record<TaskStatus, { label: string; tone: SemanticTone }> = {
  TODO: { label: "To Do", tone: "neutral" },
  IN_PROGRESS: { label: "In Progress", tone: "info" },
  BLOCKED: { label: "Blocked", tone: "warning" },
  COMPLETED: { label: "Completed", tone: "success" },
  CANCELLED: { label: "Cancelled", tone: "destructive" },
};

export const TASK_PRIORITY_META: Record<TaskPriority, { label: string; tone: SemanticTone }> = {
  LOW: { label: "Low", tone: "neutral" },
  MEDIUM: { label: "Medium", tone: "info" },
  HIGH: { label: "High", tone: "warning" },
  URGENT: { label: "Urgent", tone: "destructive" },
};

export const TASK_VISIBILITY_LABELS: Record<TaskVisibility, string> = {
  PERSONAL: "Personal (Private)",
  DEPARTMENT: "Department",
  WORKSPACE: "Workspace",
  PLATFORM: "Platform Team",
};
