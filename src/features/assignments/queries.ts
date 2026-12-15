"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getErrorMessage } from "@/lib/api/errors";
import { useTenantUrl } from "@/lib/tenancy/context";

import {
  assignEntity,
  getAssignmentAccess,
  listAssignmentRecords,
  listEntityAssignees,
  unassignEntity,
} from "./api";
import { ASSIGNMENT_RESOURCE_QUERY_KEYS } from "./assignment.constants";
import { assignmentKeys } from "./keys";

export { assignmentKeys } from "./keys";

/**
 * React hook for entity assignees.
 */
export function useEntityAssignees(entityType: string, entityId: string) {
  const tenantScope = useTenantUrl()?.slug ?? "";
  return useQuery({
    queryKey: assignmentKeys.entity(entityType, entityId, tenantScope),
    queryFn: ({ signal }) => listEntityAssignees(entityType, entityId, signal),
    enabled: Boolean(tenantScope && entityType && entityId),
  });
}

/**
 * React hook for assign entity.
 */
export function useAssignEntity(entityType: string, entityId: string) {
  const tenantScope = useTenantUrl()?.slug ?? "";
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assigneeMemberId: string) =>
      assignEntity({ entityType, entityId, assigneeMemberId }),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: assignmentKeys.entity(entityType, entityId, tenantScope),
      });
      void qc.invalidateQueries({
        predicate: (query) =>
          query.queryKey.some(
            (part) =>
              typeof part === "string" &&
              ASSIGNMENT_RESOURCE_QUERY_KEYS[entityType]?.includes(part),
          ),
      });
      toast.success("Assignee added");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

/**
 * React hook for unassign entity.
 */
export function useUnassignEntity(entityType: string, entityId: string) {
  const tenantScope = useTenantUrl()?.slug ?? "";
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assigneeMemberId: string) =>
      unassignEntity({ entityType, entityId, assigneeMemberId }),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: assignmentKeys.entity(entityType, entityId, tenantScope),
      });
      void qc.invalidateQueries({
        predicate: (query) =>
          query.queryKey.some(
            (part) =>
              typeof part === "string" &&
              ASSIGNMENT_RESOURCE_QUERY_KEYS[entityType]?.includes(part),
          ),
      });
      toast.success("Assignee removed");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useAssignmentAccess(entityType: string, entityId: string) {
  const tenantScope = useTenantUrl()?.slug ?? "";
  return useQuery({
    queryKey: [...assignmentKeys.entity(entityType, entityId, tenantScope), "access"],
    queryFn: ({ signal }) => getAssignmentAccess(entityType, entityId, signal),
    enabled: Boolean(tenantScope && entityType && entityId),
  });
}

export function useAssignmentRecords(
  entityType: string,
  search?: string,
  options?: { enabled?: boolean },
) {
  const tenantScope = useTenantUrl()?.slug ?? "";
  return useQuery({
    queryKey: [...assignmentKeys.all, tenantScope, "records", entityType, search ?? ""],
    queryFn: ({ signal }) => listAssignmentRecords(entityType, search, signal),
    enabled: Boolean(tenantScope && entityType) && (options?.enabled ?? true),
    staleTime: 30 * 1000,
  });
}
