import { api } from "@/lib/api/http";
import { buildQueryString } from "@/lib/utils";

export type EmailTemplateCategory = "MARKETING" | "TRANSACTIONAL" | "NOTIFICATION" | "CUSTOM";
export type EmailTemplateStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface PlatformEmailTemplate {
  id: string;
  tenantId?: string;
  tenantName?: string | null;
  tenantSlug?: string | null;
  name: string;
  slug: string;
  subject: string;
  category: EmailTemplateCategory;
  status: EmailTemplateStatus;
  locale: string;
  currentVersion: number;
  lastPublishedAt?: string | null;
  description?: string | null;
  senderName?: string | null;
  fromEmail?: string | null;
  replyTo?: string | null;
  htmlContent: string;
  designJson?: Record<string, unknown> | null;
  variables?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PlatformEmailDeliveryLog {
  id: string;
  tenantId?: string;
  tenantName?: string | null;
  tenantSlug?: string | null;
  templateId?: string | null;
  toEmail?: string;
  to?: string;
  subject: string;
  status: string;
  errorMessage?: string | null;
  lastError?: string | null;
  sentAt?: string | null;
  createdAt: string;
}

export interface ListPlatformEmailTemplatesParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: EmailTemplateCategory;
  status?: EmailTemplateStatus;
  tenantId?: string;
}

export interface UpsertPlatformEmailTemplateInput {
  name: string;
  slug?: string;
  subject: string;
  category?: EmailTemplateCategory;
  status?: EmailTemplateStatus;
  locale?: string;
  description?: string;
  senderName?: string | null;
  fromEmail?: string | null;
  replyTo?: string | null;
  htmlContent: string;
  designJson?: Record<string, unknown> | null;
}

export async function listPlatformEmailTemplates(
  params?: ListPlatformEmailTemplatesParams,
  signal?: AbortSignal,
) {
  const qs = buildQueryString(params);
  return api.get<{
    templates: PlatformEmailTemplate[];
    total: number;
    page: number;
    limit: number;
  }>(`/platform/email-templates${qs}`, { signal });
}

export async function createPlatformEmailTemplate(input: UpsertPlatformEmailTemplateInput) {
  return api.post<PlatformEmailTemplate>("/platform/email-templates", input);
}

export async function updatePlatformEmailTemplate(
  id: string,
  input: Partial<UpsertPlatformEmailTemplateInput>,
) {
  return api.patch<PlatformEmailTemplate>(`/platform/email-templates/${id}`, input);
}

export async function deletePlatformEmailTemplate(id: string) {
  return api.delete<{ success: boolean }>(`/platform/email-templates/${id}`);
}

export async function testSendPlatformEmailTemplate(
  id: string,
  to: string,
  variables: Record<string, string> = {},
) {
  return api.post<{ sent: boolean; messageId: string }>(
    `/platform/email-templates/${id}/test-send`,
    { to, variables },
  );
}

export async function listPlatformEmailDeliveryLogs(
  params?: { page?: number; limit?: number; search?: string; status?: string },
  signal?: AbortSignal,
) {
  const qs = buildQueryString(params);
  return api.get<{
    logs: PlatformEmailDeliveryLog[];
    total: number;
    page: number;
    limit: number;
  }>(`/platform/email-templates/delivery-logs${qs}`, { signal });
}

export interface PlatformEmailTemplateVersion {
  id: string;
  templateId: string;
  versionNumber: number;
  subject: string;
  htmlContent: string;
  designJson?: Record<string, unknown> | null;
  variables?: string[];
  changelog?: string | null;
  createdAt: string;
}

export async function listPlatformEmailTemplateVersions(id: string, signal?: AbortSignal) {
  return api.get<PlatformEmailTemplateVersion[]>(`/platform/email-templates/${id}/versions`, {
    signal,
  });
}

export async function rollbackPlatformEmailTemplateVersion(id: string, version: number) {
  return api.post<PlatformEmailTemplate>(
    `/platform/email-templates/${id}/versions/${version}/rollback`,
    {},
  );
}

// Cross-tenant oversight
export async function listCrossTenantEmailTemplates(
  params?: ListPlatformEmailTemplatesParams,
  signal?: AbortSignal,
) {
  const qs = buildQueryString(params);
  return api.get<{
    templates: PlatformEmailTemplate[];
    total: number;
    page: number;
    limit: number;
  }>(`/platform/email-templates/tenants${qs}`, { signal });
}

export async function createCrossTenantEmailTemplate(
  tenantId: string,
  input: UpsertPlatformEmailTemplateInput,
) {
  return api.post<PlatformEmailTemplate>(`/platform/email-templates/tenants/${tenantId}`, input);
}

export async function updateCrossTenantEmailTemplate(
  tenantId: string,
  id: string,
  input: Partial<UpsertPlatformEmailTemplateInput>,
) {
  return api.patch<PlatformEmailTemplate>(
    `/platform/email-templates/tenants/${tenantId}/${id}`,
    input,
  );
}

export async function deleteCrossTenantEmailTemplate(tenantId: string, id: string) {
  return api.delete<{ success: boolean }>(`/platform/email-templates/tenants/${tenantId}/${id}`);
}

export async function testSendCrossTenantEmailTemplate(
  tenantId: string,
  id: string,
  to: string,
  variables: Record<string, string> = {},
) {
  return api.post<{ sent: boolean; messageId: string }>(
    `/platform/email-templates/tenants/${tenantId}/${id}/test-send`,
    { to, variables },
  );
}

export async function listCrossTenantEmailDeliveryLogs(
  params?: { page?: number; limit?: number; tenantId?: string; search?: string; status?: string },
  signal?: AbortSignal,
) {
  const qs = buildQueryString(params);
  return api.get<{
    logs: PlatformEmailDeliveryLog[];
    total: number;
    page: number;
    limit: number;
  }>(`/platform/email-templates/tenants/delivery-logs${qs}`, { signal });
}
