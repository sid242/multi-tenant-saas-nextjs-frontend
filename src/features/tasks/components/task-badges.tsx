"use client";

import { StatusBadge } from "@/components/molecules/status-badge";

import {
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  type TaskPriority,
  type TaskStatus,
} from "../constants";

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const meta = TASK_STATUS_META[status] ?? { label: status, tone: "neutral" as const };
  return <StatusBadge tone={meta.tone} label={meta.label} />;
}

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  const meta = TASK_PRIORITY_META[priority] ?? { label: priority, tone: "neutral" as const };
  return <StatusBadge tone={meta.tone} label={meta.label} />;
}
