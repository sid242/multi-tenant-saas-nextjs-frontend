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
 * @param params - Input parameter.
 * @param signal - Input parameter.
 */
export const listEmailTemplates = (params?: ListEmailTemplatesParams, signal?: AbortSignal) => {
  const qs = buildQueryString(params);
  return api.get<EmailTemplateListResponse>(`/email-templates${qs}`, { signal });
};

/**
 * Retrieves email template.
 * @param id - Input parameter.
 * @param signal - Input parameter.
 */
export const getEmailTemplate = (id: string, signal?: AbortSignal) =>
  api.get<EmailTemplate>(`/email-templates/${id}`, { signal });

/**
 * Creates email template.
 * @param data - Input parameter.
 */
export const createEmailTemplate = (data: CreateEmailTemplateInput) =>
  api.post<EmailTemplate>("/email-templates", data);

/**
 * Updates email template.
 * @param id - Input parameter.
 * @param data - Input parameter.
 */
export const updateEmailTemplate = (id: string, data: UpdateEmailTemplateInput) =>
  api.put<EmailTemplate>(`/email-templates/${id}`, data);

/**
 * Deletes email template.
 * @param id - Input parameter.
 */
export const deleteEmailTemplate = (id: string) =>
  api.delete<{ message: string }>(`/email-templates/${id}`);

/**
 * Handles test send email template.
 * @param id - Input parameter.
 * @param data - Input parameter.
 */
export const testSendEmailTemplate = (id: string, data: TestSendEmailTemplateInput) =>
  api.post<{ success: boolean; message: string; renderedSubject: string }>(
    `/email-templates/${id}/test-send`,
    data,
  );

// Versions
/**
 * Lists template versions.
 * @param templateId - Input parameter.
 * @param signal - Input parameter.
 */
export const listTemplateVersions = (templateId: string, signal?: AbortSignal) =>
  api.get<EmailTemplateVersion[]>(`/email-templates/${templateId}/versions`, { signal });

/**
 * Handles rollback template version.
 * @param templateId - Input parameter.
 * @param version - Input parameter.
 */
export const rollbackTemplateVersion = (templateId: string, version: number) =>
  api.post<EmailTemplate>(`/email-templates/${templateId}/rollback/${version}`, {});

// Delivery Logs
/**
 * Lists delivery logs.
 * @param params - Input parameter.
 * @param signal - Input parameter.
 */
export const listDeliveryLogs = (params?: ListDeliveryLogsParams, signal?: AbortSignal) => {
  const qs = buildQueryString(params);
  return api.get<DeliveryLogsResponse>(`/email-templates/delivery-logs${qs}`, { signal });
};

// Suppressions
/**
 * Lists suppressions.
 * @param params - Input parameter.
 * @param signal - Input parameter.
 */
export const listSuppressions = (params?: ListSuppressionsParams, signal?: AbortSignal) => {
  const qs = buildQueryString(params);
  return api.get<SuppressionsResponse>(`/email-templates/suppressions${qs}`, { signal });
};

/**
 * Creates suppression.
 * @param data - Input parameter.
 */
export const createSuppression = (data: CreateSuppressionInput) =>
  api.post<void>("/email-templates/suppressions", data);

/**
 * Deletes suppression.
 * @param id - Input parameter.
 */
export const deleteSuppression = (id: string) =>
  api.delete<{ message: string }>(`/email-templates/suppressions/${id}`);
