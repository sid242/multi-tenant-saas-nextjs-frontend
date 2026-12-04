import { api } from "@/lib/api/http";

import type {
  ActivityFeedItem,
  AnalyticsOverview,
  CreateReportDefinitionInput,
  PlatformMetrics,
  ReportDefinition,
  ReportRun,
  UsageDailyItem,
} from "./types";

// ─── Tenant Analytics ────────────────────────────────────────────────────────

/**
 * Retrieves analytics overview.
 * @param tenantId - Input parameter.
 * @param range - Input parameter.
 */
export const getAnalyticsOverview = (tenantId: string, range: "7d" | "30d" | "90d" = "30d") =>
  api.get<AnalyticsOverview>(`/tenants/${tenantId}/analytics/overview?range=${range}`);

/**
 * Retrieves tenant usage.
 * @param tenantId - Input parameter.
 * @param params - Input parameter.
 */
export const getTenantUsage = (
  tenantId: string,
  params?: { from?: string; to?: string; meter?: string },
) => {
  const query = new URLSearchParams();
  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);
  if (params?.meter) query.set("meter", params.meter);
  const qs = query.toString();
  return api.get<UsageDailyItem[]>(`/tenants/${tenantId}/usage${qs ? `?${qs}` : ""}`);
};

/**
 * Retrieves activity feed.
 * @param tenantId - Input parameter.
 * @param params - Input parameter.
 */
export const getActivityFeed = (
  tenantId: string,
  params?: { limit?: number; cursor?: string; entityType?: string },
) => {
  const query = new URLSearchParams();
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.cursor) query.set("cursor", params.cursor);
  if (params?.entityType) query.set("entityType", params.entityType);
  const qs = query.toString();
  return api.get<ActivityFeedItem[]>(`/tenants/${tenantId}/activity${qs ? `?${qs}` : ""}`);
};

// ─── Reports & Exports ───────────────────────────────────────────────────────

/**
 * Lists report definitions.
 * @param tenantId - Input parameter.
 */
export const listReportDefinitions = (tenantId: string) =>
  api.get<ReportDefinition[]>(`/tenants/${tenantId}/reports/definitions`);

/**
 * Creates report definition.
 * @param tenantId - Input parameter.
 * @param input - Input parameter.
 */
export const createReportDefinition = (tenantId: string, input: CreateReportDefinitionInput) =>
  api.post<ReportDefinition>(`/tenants/${tenantId}/reports/definitions`, input);

/**
 * Triggers report run.
 * @param tenantId - Input parameter.
 * @param definitionId - Input parameter.
 */
export const triggerReportRun = (tenantId: string, definitionId: string) =>
  api.post<ReportRun>(`/tenants/${tenantId}/reports/definitions/${definitionId}/run`);

/**
 * Lists report runs.
 * @param tenantId - Input parameter.
 * @param definitionId - Input parameter.
 */
export const listReportRuns = (tenantId: string, definitionId?: string) => {
  const query = definitionId ? `?definitionId=${encodeURIComponent(definitionId)}` : "";
  return api.get<ReportRun[]>(`/tenants/${tenantId}/reports/runs${query}`);
};

// ─── Platform Executive Metrics ──────────────────────────────────────────────

/** Retrieves platform metrics overview. */
export const getPlatformMetricsOverview = () =>
  api.get<PlatformMetrics>("/platform/metrics/overview");
