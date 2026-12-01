import { z } from "zod";

import { api } from "@/lib/api/http";

import { supportApprovalSchema, type SupportRequest } from "./schemas";

/**
 * Fetch pending support approvals for an operator or workspace owner.
 * @param tenantId Workspace ID for owner consent; omit for the platform staff surface.
 * @param signal Optional cancellation signal.
 * @returns Validated approval records visible to the caller.
 * @throws ApiError on HTTP failure, or ZodError when the response contract is invalid.
 */
export async function getSupportApprovals(tenantId?: string, signal?: AbortSignal) {
  return z
    .array(supportApprovalSchema)
    .parse(
      await api.get<unknown>(
        tenantId ? `/tenants/${tenantId}/support-approvals` : "/platform/support-approvals",
        { signal },
      ),
    );
}
/**
 * Request separate approval for support access through the platform staff surface.
 * @param input Workspace, scope, approval authority, target, reason and duration.
 * @returns The validated approval request created by the backend.
 * @throws ApiError on HTTP failure, or ZodError when the response contract is invalid.
 */
export async function requestSupportApproval(input: SupportRequest) {
  const { tenantId, targetUserId, ...data } = input;
  return supportApprovalSchema.parse(
    await api.post<unknown>(`/platform/tenants/${tenantId}/support-approvals`, {
      ...data,
      mode: targetUserId ? "AS_MEMBER" : "TENANT_SCOPED",
      ...(targetUserId ? { targetUserId } : {}),
    }),
  );
}
/**
 * Approve a support request as a different authorized operator or workspace owner.
 * @param approvalId Approval request ID.
 * @param tenantId Workspace ID for owner consent; omit for platform staff approval.
 * @returns The validated, updated approval record.
 * @throws ApiError on HTTP failure, or ZodError when the response contract is invalid.
 */
export async function approveSupportAccess(approvalId: string, tenantId?: string) {
  return supportApprovalSchema.parse(
    await api.post<unknown>(
      tenantId
        ? `/tenants/${tenantId}/support-approvals/${approvalId}/approve`
        : `/platform/support-approvals/${approvalId}/approve`,
      {},
    ),
  );
}
