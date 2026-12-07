"use client";

import { api } from "@/lib/api/http";

import type { AssignmentInput, EntityAssignmentRecord } from "./types";

/**
 * Lists entity assignees.
 */
export async function listEntityAssignees(
  entityType: string,
  entityId: string,
  signal?: AbortSignal,
): Promise<EntityAssignmentRecord[]> {
  const data = await api.get<EntityAssignmentRecord[]>(
    `/org/assignments/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId)}`,
    { signal },
  );
  return Array.isArray(data) ? data : [];
}

/**
 * Assigns entity.
 */
export async function assignEntity(input: AssignmentInput): Promise<EntityAssignmentRecord> {
  return api.post<EntityAssignmentRecord>("/org/assignments", input);
}

/**
 * Handles unassign entity.
 */
export async function unassignEntity(input: AssignmentInput): Promise<{ removed: boolean }> {
  return api.delete<{ removed: boolean }>("/org/assignments", { data: input });
}

export async function getAssignmentAccess(
  entityType: string,
  entityId: string,
  signal?: AbortSignal,
): Promise<{ canManage: boolean }> {
  return api.get(
    `/org/assignments/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId)}/access`,
    { signal },
  );
}
