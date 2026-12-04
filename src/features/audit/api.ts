import { api } from "@/lib/api/http";
import { buildQueryString } from "@/lib/utils";

import type { UpdateTenantAuditPolicyInput } from "./schemas";
import type { AuditLogsFilter, AuditLogsResponse, TenantAuditPolicy } from "./types";

/**
 * Retrieves tenant audit logs.
 * @param tenantId - Input parameter.
 * @param filters - Input parameter.
 * @param signal - Input parameter.
 */
export async function getTenantAuditLogs(
  tenantId: string,
  filters?: AuditLogsFilter,
  signal?: AbortSignal,
): Promise<AuditLogsResponse> {
  const query = filters ? buildQueryString(filters as Record<string, unknown>) : "";
  const endpoint = `/tenants/${tenantId}/audit${query ? `?${query}` : ""}`;
  return api.get<AuditLogsResponse>(endpoint, { signal });
}

/**
 * Exports tenant audit logs.
 * @param tenantId - Input parameter.
 * @param filters - Input parameter.
 * @param format - Input parameter.
 */
export async function exportTenantAuditLogs(
  tenantId: string,
  filters?: AuditLogsFilter,
  format: "csv" | "json" = "csv",
): Promise<Blob> {
  const queryParams = { ...(filters ?? {}), format };
  const query = buildQueryString(queryParams as Record<string, unknown>);
  const endpoint = `/tenants/${tenantId}/audit/export${query ? `?${query}` : ""}`;

  const response = await fetch(`/api/proxy${endpoint}`, {
    method: "GET",
    headers: {
      Accept: format === "json" ? "application/json" : "text/csv",
    },
  });

  if (!response.ok) {
    throw new Error(`Export failed with status ${response.status}`);
  }

  return response.blob();
}

/**
 * Retrieves tenant audit policy.
 * @param tenantId - Input parameter.
 * @param signal - Input parameter.
 */
export async function getTenantAuditPolicy(
  tenantId: string,
  signal?: AbortSignal,
): Promise<TenantAuditPolicy> {
  return api.get<TenantAuditPolicy>(`/tenants/${tenantId}/audit/policy`, { signal });
}

/**
 * Updates tenant audit policy.
 * @param tenantId - Input parameter.
 * @param input - Input parameter.
 */
export async function updateTenantAuditPolicy(
  tenantId: string,
  input: UpdateTenantAuditPolicyInput,
): Promise<TenantAuditPolicy> {
  return api.put<TenantAuditPolicy>(`/tenants/${tenantId}/audit/policy`, input);
}

export interface VerifyAuditChainResult {
  verified: boolean;
  totalChecked: number;
  error?: string;
}

/**
 * Verifies tenant audit chain.
 * @param tenantId - Input parameter.
 */
export async function verifyTenantAuditChain(tenantId: string): Promise<VerifyAuditChainResult> {
  return api.get<VerifyAuditChainResult>(`/tenants/${tenantId}/audit/verify`);
}
