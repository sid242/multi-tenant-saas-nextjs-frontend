import { z } from "zod";

import { api } from "@/lib/api/http";

import { supportApprovalSchema, type SupportRequest } from "./schemas";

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
