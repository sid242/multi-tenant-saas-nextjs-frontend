import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { approveSupportAccess, getSupportApprovals, requestSupportApproval } from "./api";
import { supportApprovalKeys } from "./keys";

/**
 * Handles support approvals query options.
 * @param tenantId - Input parameter.
 */
export const supportApprovalsQueryOptions = (tenantId?: string) =>
  queryOptions({
    queryKey: supportApprovalKeys.list(tenantId),
    queryFn: ({ signal }) => getSupportApprovals(tenantId, signal),
    refetchInterval: 30_000,
  });
/**
 * React hook for support approvals.
 * @param tenantId - Input parameter.
 * @param enabled - Input parameter.
 */
export function useSupportApprovals(tenantId?: string, enabled = true) {
  return useQuery({ ...supportApprovalsQueryOptions(tenantId), enabled });
}
/** React hook for request support approval. */
export function useRequestSupportApproval() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: requestSupportApproval,
    onSuccess: () => client.invalidateQueries({ queryKey: supportApprovalKeys.all }),
  });
}
/**
 * React hook for approve support access.
 * @param tenantId - Input parameter.
 */
export function useApproveSupportAccess(tenantId?: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => approveSupportAccess(id, tenantId),
    onSuccess: () => client.invalidateQueries({ queryKey: supportApprovalKeys.all }),
  });
}
