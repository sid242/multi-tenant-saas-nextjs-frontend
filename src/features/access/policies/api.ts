import { z } from "zod";

import { api } from "@/lib/api/http";
import { buildQueryString } from "@/lib/utils";

import { policyTemplateInputSchema } from "./schemas";
import type {
  CreatePolicyInput,
  EvaluatePolicyInput,
  EvaluationResult,
  ListPoliciesFilter,
  Policy,
  PolicyRegistry,
  UpdatePolicyInput,
} from "./types";

export async function createPolicyTemplate(
  input: z.infer<typeof policyTemplateInputSchema>,
): Promise<Policy> {
  return api.post<Policy>("/policies/from-template", policyTemplateInputSchema.parse(input));
}

/**
 * Retrieves policies.
 */
export async function getPolicies(
  params?: ListPoliciesFilter,
  signal?: AbortSignal,
): Promise<{ items: Policy[]; total: number; page: number; limit: number }> {
  const qs = buildQueryString(params);
  const res = await api.get<
    | Policy[]
    | {
        items?: Policy[];
        data?: Policy[];
        meta?: { total?: number; page?: number; limit?: number };
      }
  >(`/policies${qs}`, { signal });
  if (Array.isArray(res)) {
    return { items: res, total: res.length, page: 1, limit: res.length };
  }
  if (res && Array.isArray(res.items)) {
    return {
      items: res.items,
      total: res.meta?.total ?? res.items.length,
      page: res.meta?.page ?? 1,
      limit: res.meta?.limit ?? 20,
    };
  }
  if (res && Array.isArray(res.data)) {
    return {
      items: res.data,
      total: res.meta?.total ?? res.data.length,
      page: res.meta?.page ?? 1,
      limit: res.meta?.limit ?? 20,
    };
  }
  return { items: [], total: 0, page: 1, limit: 20 };
}

/**
 * Retrieves policy.
 */
export async function getPolicy(policyId: string, signal?: AbortSignal): Promise<Policy> {
  return api.get<Policy>(`/policies/${policyId}`, { signal });
}

/**
 * Creates policy.
 */
export async function createPolicy(input: CreatePolicyInput): Promise<Policy> {
  return api.post<Policy>("/policies", input);
}

/**
 * Updates policy.
 */
export async function updatePolicy(policyId: string, input: UpdatePolicyInput): Promise<Policy> {
  return api.patch<Policy>(`/policies/${policyId}`, input);
}

/**
 * Deletes policy.
 */
export async function deletePolicy(policyId: string): Promise<void> {
  await api.delete(`/policies/${policyId}`);
}

/**
 * Attaches policy to role.
 */
export async function attachPolicyToRole(policyId: string, roleId: string): Promise<void> {
  await api.post(`/policies/${policyId}/roles/${roleId}`, {});
}

/**
 * Detaches policy from role.
 */
export async function detachPolicyFromRole(policyId: string, roleId: string): Promise<void> {
  await api.delete(`/policies/${policyId}/roles/${roleId}`);
}

/**
 * Retrieves role policies.
 */
export async function getRolePolicies(roleId: string, signal?: AbortSignal): Promise<Policy[]> {
  const res = await api.get<Policy[] | { data: Policy[] }>(`/policies/roles/${roleId}`, {
    signal,
  });
  if (Array.isArray(res)) return res;
  if (res && "data" in res && Array.isArray(res.data)) return res.data;
  return [];
}

/**
 * Retrieves policy registry.
 */
export async function getPolicyRegistry(signal?: AbortSignal): Promise<PolicyRegistry> {
  const res = await api.get<PolicyRegistry | { data: PolicyRegistry }>("/policies/registry", {
    signal,
  });
  if (res && "data" in res && (res as { data: PolicyRegistry }).data) {
    return (res as { data: PolicyRegistry }).data;
  }
  return res as PolicyRegistry;
}

/**
 * Evaluates dry run.
 */
export async function evaluateDryRun(
  input: EvaluatePolicyInput,
  signal?: AbortSignal,
): Promise<EvaluationResult> {
  const res = await api.post<EvaluationResult | { data: EvaluationResult }>(
    "/policies/evaluate",
    input,
    {
      signal,
    },
  );
  if (res && "data" in res && (res as { data: EvaluationResult }).data) {
    return (res as { data: EvaluationResult }).data;
  }
  return res as EvaluationResult;
}
