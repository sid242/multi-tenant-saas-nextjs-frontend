import { api } from "@/lib/api/http";
import { buildQueryString } from "@/lib/utils";

import type {
  CreateEmailTemplateInput,
  CreateSuppressionInput,
  DeliveryLogsResponse,
  EmailTemplate,
  EmailTemplateListResponse,
  EmailTemplateVersion,
  ListDeliveryLogsParams,
  ListEmailTemplatesParams,
  ListSuppressionsParams,
  SuppressionsResponse,
  TestSendEmailTemplateInput,
  UpdateEmailTemplateInput,
} from "./types";

/**
 * Lists email templates.
 */
export const listEmailTemplates = (params?: ListEmailTemplatesParams, signal?: AbortSignal) => {
  const qs = buildQueryString(params);
  return api.get<EmailTemplateListResponse>(`/email-templates${qs}`, { signal });
};

/**
 * Retrieves email template.
 */
export const getEmailTemplate = (id: string, signal?: AbortSignal) =>
  api.get<EmailTemplate>(`/email-templates/${id}`, { signal });

/**
 * Creates email template.
 */
export const createEmailTemplate = (data: CreateEmailTemplateInput) =>
  api.post<EmailTemplate>("/email-templates", data);

/**
 * Updates email template.
 */
export const updateEmailTemplate = (id: string, data: UpdateEmailTemplateInput) =>
  api.put<EmailTemplate>(`/email-templates/${id}`, data);

/**
 * Deletes email template.
 */
export const deleteEmailTemplate = (id: string) =>
  api.delete<{ message: string }>(`/email-templates/${id}`);

/**
 * Handles test send email template.
 */
export const testSendEmailTemplate = (id: string, data: TestSendEmailTemplateInput) =>
  api.post<{ success: boolean; message: string; renderedSubject: string }>(
    `/email-templates/${id}/test-send`,
    data,
  );

// Versions
/**
 * Lists template versions.
 */
export const listTemplateVersions = (templateId: string, signal?: AbortSignal) =>
  api.get<EmailTemplateVersion[]>(`/email-templates/${templateId}/versions`, { signal });

/**
 * Handles rollback template version.
 */
export const rollbackTemplateVersion = (templateId: string, version: number) =>
  api.post<EmailTemplate>(`/email-templates/${templateId}/rollback/${version}`, {});

// Delivery Logs
/**
 * Lists delivery logs.
 */
export const listDeliveryLogs = (params?: ListDeliveryLogsParams, signal?: AbortSignal) => {
  const qs = buildQueryString(params);
  return api.get<DeliveryLogsResponse>(`/email-templates/delivery-logs${qs}`, { signal });
};

// Suppressions
/**
 * Lists suppressions.
 */
export const listSuppressions = (params?: ListSuppressionsParams, signal?: AbortSignal) => {
  const qs = buildQueryString(params);
  return api.get<SuppressionsResponse>(`/email-templates/suppressions${qs}`, { signal });
};

/**
 * Creates suppression.
 */
export const createSuppression = (data: CreateSuppressionInput) =>
  api.post<void>("/email-templates/suppressions", data);

/**
 * Deletes suppression.
 */
export const deleteSuppression = (id: string) =>
  api.delete<{ message: string }>(`/email-templates/suppressions/${id}`);
