import { api } from "@/lib/api/http";

import {
  webhookDeliveryResponseSchema,
  type CreateApiKeyValues,
  type CreateWebhookEndpointValues,
  type UpdateWebhookEndpointValues,
} from "./schemas";
import type {
  ApiKeyItem,
  CreatedApiKeyResult,
  CreatedWebhookEndpointResult,
  RotatedApiKeyResult,
  WebhookEndpointItem,
} from "./types";

// ─── API Keys API ────────────────────────────────────────────────────────────

/**
 * Lists api keys.
 */
export const listApiKeys = async (
  tenantId: string,
): Promise<{ items: ApiKeyItem[]; total: number }> => {
  const res = await api.get<ApiKeyItem[] | { items: ApiKeyItem[]; total: number }>(
    `/tenants/${tenantId}/developers/api-keys`,
  );
  return Array.isArray(res) ? { items: res, total: res.length } : res;
};

/**
 * Creates api key.
 */
export const createApiKey = (tenantId: string, values: CreateApiKeyValues) => {
  const allowedIps = values.allowedIps
    ? values.allowedIps
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined;

  return api.post<CreatedApiKeyResult>(`/tenants/${tenantId}/developers/api-keys`, {
    name: values.name,
    scopes: values.scopes,
    rateLimitPerMin: values.rateLimitPerMin,
    allowedIps,
    expiresInDays: values.expiresInDays,
  });
};

/**
 * Rotates api key.
 */
export const rotateApiKey = (tenantId: string, keyId: string) =>
  api.post<RotatedApiKeyResult>(`/tenants/${tenantId}/developers/api-keys/${keyId}/rotate`);

/**
 * Revokes api key.
 */
export const revokeApiKey = (tenantId: string, keyId: string) =>
  api.delete<{ id: string; revoked: boolean }>(`/tenants/${tenantId}/developers/api-keys/${keyId}`);

// ─── Webhooks API ────────────────────────────────────────────────────────────

/**
 * Lists webhook endpoints.
 */
export const listWebhookEndpoints = async (
  tenantId: string,
): Promise<{ items: WebhookEndpointItem[]; total: number }> => {
  const res = await api.get<
    WebhookEndpointItem[] | { items: WebhookEndpointItem[]; total: number }
  >(`/tenants/${tenantId}/developers/webhooks`);
  return Array.isArray(res) ? { items: res, total: res.length } : res;
};

/**
 * Creates webhook endpoint.
 */
export const createWebhookEndpoint = (tenantId: string, values: CreateWebhookEndpointValues) =>
  api.post<CreatedWebhookEndpointResult>(`/tenants/${tenantId}/developers/webhooks`, values);

/**
 * Updates webhook endpoint.
 */
export const updateWebhookEndpoint = (
  tenantId: string,
  endpointId: string,
  values: UpdateWebhookEndpointValues,
) =>
  api.patch<WebhookEndpointItem>(`/tenants/${tenantId}/developers/webhooks/${endpointId}`, values);

/**
 * Deletes webhook endpoint.
 */
export const deleteWebhookEndpoint = (tenantId: string, endpointId: string) =>
  api.delete<{ id: string; deleted: boolean }>(
    `/tenants/${tenantId}/developers/webhooks/${endpointId}`,
  );

/**
 * Rotates webhook secret.
 */
export const rotateWebhookSecret = (tenantId: string, endpointId: string) =>
  api.post<{ secret: string }>(
    `/tenants/${tenantId}/developers/webhooks/${endpointId}/rotate-secret`,
  );

/**
 * Sends test webhook.
 */
export const sendTestWebhook = (tenantId: string, endpointId: string) =>
  api.post<{ deliveryId: string; status: string }>(
    `/tenants/${tenantId}/developers/webhooks/${endpointId}/test`,
  );

/**
 * Lists webhook deliveries.
 */
export interface WebhookDeliveryFilter {
  status?: "all" | "PENDING" | "SUCCESS" | "FAILED";
  httpStatus?: number;
  page?: number;
  limit?: number;
}
export const listWebhookDeliveries = async (
  tenantId: string,
  endpointId: string,
  filters: WebhookDeliveryFilter = {},
  signal?: AbortSignal,
) => {
  const response = webhookDeliveryResponseSchema.parse(
    await api.get<unknown>(`/tenants/${tenantId}/developers/webhooks/${endpointId}/deliveries`, {
      params: filters,
      signal,
    }),
  );
  return {
    ...response,
    items: response.items.map((row) => ({
      id: row.id,
      endpointId: row.endpointId,
      event: row.eventType,
      deliveryStatus: row.status,
      httpStatus: row.responseStatus,
      responseBody: row.responseBodySnippet,
      error: null,
      attemptNumber: row.attempt,
      durationMs: row.durationMs,
      deliveredAt: row.status === "SUCCESS" ? row.updatedAt : null,
      createdAt: row.createdAt,
      payload: row.payload,
    })),
  };
};

/**
 * Handles redeliver webhook.
 */
export const redeliverWebhook = (tenantId: string, endpointId: string, deliveryId: string) =>
  api.post<{ success: boolean; message: string }>(
    `/tenants/${tenantId}/developers/webhooks/${endpointId}/deliveries/${deliveryId}/redeliver`,
  );
