import { api } from "@/lib/api/http";

import type { RequestAccountDeletionInput, RequestTenantClosureInput } from "./schemas";
import type {
  AccountDeletionStatus,
  ConsentStatusResponse,
  DataExportRequest,
  TenantClosureStatus,
} from "./types";

// User Privacy & DSAR
/** Requests user data export. */
export const requestUserDataExport = () => api.post<DataExportRequest>("/users/me/data-export");

/** Lists user data exports. */
export const listUserDataExports = () => api.get<DataExportRequest[]>("/users/me/data-exports");

/**
 * Requests account deletion.
 * @param data - Input parameter.
 */
export const requestAccountDeletion = (data: RequestAccountDeletionInput) =>
  api.post<AccountDeletionStatus>("/users/me/delete-request", data);

/** Cancels account deletion. */
export const cancelAccountDeletion = () =>
  api.post<{ success: boolean; message: string }>("/users/me/delete-request/cancel");

/** Retrieves account deletion status. */
export const getAccountDeletionStatus = () =>
  api.get<AccountDeletionStatus | null>("/users/me/delete-request");

// Workspace Privacy & Closure
/**
 * Requests tenant data export.
 * @param tenantId - Input parameter.
 */
export const requestTenantDataExport = (tenantId: string) =>
  api.post<DataExportRequest>(`/tenants/${tenantId}/data-export`);

/**
 * Lists tenant data exports.
 * @param tenantId - Input parameter.
 */
export const listTenantDataExports = (tenantId: string) =>
  api.get<DataExportRequest[]>(`/tenants/${tenantId}/data-exports`);

/**
 * Requests tenant closure.
 * @param tenantId - Input parameter.
 * @param data - Input parameter.
 */
export const requestTenantClosure = (tenantId: string, data: RequestTenantClosureInput) =>
  api.post<{
    tenantId: string;
    name: string;
    slug: string;
    closedAt: string;
    purgeScheduledAt: string;
    gracePeriodDays: number;
    status: string;
  }>(`/tenants/${tenantId}/close`, data);

/**
 * Cancels tenant closure.
 * @param tenantId - Input parameter.
 */
export const cancelTenantClosure = (tenantId: string) =>
  api.post<{ tenantId: string; name: string; slug: string; status: string; message: string }>(
    `/tenants/${tenantId}/close/cancel`,
  );

/**
 * Retrieves tenant closure status.
 * @param tenantId - Input parameter.
 */
export const getTenantClosureStatus = (tenantId: string) =>
  api.get<TenantClosureStatus>(`/tenants/${tenantId}/close`);

// Consents
/** Retrieves consent status. */
export const getConsentStatus = () => api.get<ConsentStatusResponse>("/consent/status");

/**
 * Records consent.
 * @param data - Input parameter.
 */
export const recordConsent = (data: { type: string; version: string; tenantId?: string }) =>
  api.post<{ id: string; type: string; version: string }>("/consent", data);
