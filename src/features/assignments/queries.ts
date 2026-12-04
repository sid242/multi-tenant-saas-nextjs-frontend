"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getErrorMessage } from "@/lib/api/errors";

import { assignEntity, listEntityAssignees, unassignEntity } from "./api";

export const assignmentKeys = {
  all: ["assignments"] as const,
  entity: (entityType: string, entityId: string) =>
    [...assignmentKeys.all, entityType, entityId] as const,
};

/**
 * React hook for entity assignees.
 * @param entityType - Input parameter.
 * @param entityId - Input parameter.
 */
export function useEntityAssignees(entityType: string, entityId: string) {
  return useQuery({
    queryKey: assignmentKeys.entity(entityType, entityId),
    queryFn: ({ signal }) => listEntityAssignees(entityType, entityId, signal),
    enabled: Boolean(entityType && entityId),
  });
}

/**
 * React hook for assign entity.
 * @param entityType - Input parameter.
 * @param entityId - Input parameter.
 */
export function useAssignEntity(entityType: string, entityId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assigneeMemberId: string) =>
      assignEntity({ entityType, entityId, assigneeMemberId }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: assignmentKeys.entity(entityType, entityId) });
      toast.success("Assignee added");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

/**
 * React hook for unassign entity.
 * @param entityType - Input parameter.
 * @param entityId - Input parameter.
 */
export function useUnassignEntity(entityType: string, entityId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assigneeMemberId: string) =>
      unassignEntity({ entityType, entityId, assigneeMemberId }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: assignmentKeys.entity(entityType, entityId) });
      toast.success("Assignee removed");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
