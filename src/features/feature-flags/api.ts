import { api } from "@/lib/api/http";

/**
 * Resolves feature flags.
 */
export const resolveFeatureFlags = (tenantId?: string) =>
  tenantId
    ? api.get<Record<string, unknown>>(`/tenants/${tenantId}/flags`)
    : api.get<Record<string, unknown>>("/feature-flags/resolve");

/**
 * Evaluates single feature flag.
 */
export const evaluateSingleFeatureFlag = (key: string, tenantId?: string) =>
  api.get<{ key: string; value: unknown }>(
    `/feature-flags/evaluate/${key}${tenantId ? `?tenantId=${tenantId}` : ""}`,
  );
