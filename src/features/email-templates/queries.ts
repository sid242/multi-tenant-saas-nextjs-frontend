"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createEmailTemplate,
  createSuppression,
  deleteEmailTemplate,
  deleteSuppression,
  getEmailTemplate,
  listDeliveryLogs,
  listEmailTemplates,
  listSuppressions,
  listTemplateVersions,
  rollbackTemplateVersion,
  testSendEmailTemplate,
  updateEmailTemplate,
} from "./api";
import { emailTemplatesKeys } from "./keys";
import type {
  CreateEmailTemplateInput,
  CreateSuppressionInput,
  ListDeliveryLogsParams,
  ListEmailTemplatesParams,
  ListSuppressionsParams,
  TestSendEmailTemplateInput,
  UpdateEmailTemplateInput,
} from "./types";

/**
 * React hook for email templates.
 * @param params - Input parameter.
 */
export function useEmailTemplates(params?: ListEmailTemplatesParams) {
  return useQuery({
    queryKey: emailTemplatesKeys.list(params as Record<string, unknown>),
    queryFn: ({ signal }) => listEmailTemplates(params, signal),
  });
}

/**
 * React hook for email template.
 * @param id - Input parameter.
 */
export function useEmailTemplate(id?: string) {
  return useQuery({
    queryKey: emailTemplatesKeys.detail(id || ""),
    queryFn: ({ signal }) => getEmailTemplate(id!, signal),
    enabled: Boolean(id),
  });
}

/**
 * React hook for create email template.
 * @param options - Input parameter.
 */
export function useCreateEmailTemplate(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateEmailTemplateInput) => createEmailTemplate(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailTemplatesKeys.all });
      toast.success("Email template created successfully");
      options?.onSuccess?.();
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Failed to create email template";
      toast.error(msg);
    },
  });
}

/**
 * React hook for update email template.
 * @param options - Input parameter.
 */
export function useUpdateEmailTemplate(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateEmailTemplateInput }) =>
      updateEmailTemplate(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailTemplatesKeys.all });
      toast.success("Email template updated successfully");
      options?.onSuccess?.();
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Failed to update email template";
      toast.error(msg);
    },
  });
}

/** React hook for delete email template. */
export function useDeleteEmailTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteEmailTemplate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailTemplatesKeys.all });
      toast.success("Email template deleted successfully");
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Failed to delete email template";
      toast.error(msg);
    },
  });
}

/** React hook for test send email template. */
export function useTestSendEmailTemplate() {
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: TestSendEmailTemplateInput }) =>
      testSendEmailTemplate(id, data),
    onSuccess: (res) => {
      toast.success(res?.message || "Test email dispatched successfully");
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Failed to send test email";
      toast.error(msg);
    },
  });
}

// Template Versions & Rollback
/**
 * React hook for template versions.
 * @param templateId - Input parameter.
 */
export function useTemplateVersions(templateId?: string) {
  return useQuery({
    queryKey: emailTemplatesKeys.versions(templateId || ""),
    queryFn: ({ signal }) => listTemplateVersions(templateId!, signal),
    enabled: Boolean(templateId),
  });
}

/**
 * React hook for rollback template version.
 * @param options - Input parameter.
 */
export function useRollbackTemplateVersion(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ templateId, version }: { templateId: string; version: number }) =>
      rollbackTemplateVersion(templateId, version),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: emailTemplatesKeys.all });
      toast.success(`Template rolled back to version ${vars.version}`);
      options?.onSuccess?.();
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Failed to rollback template";
      toast.error(msg);
    },
  });
}

// Delivery Logs
/**
 * React hook for email delivery logs.
 * @param params - Input parameter.
 * @param options - Input parameter.
 */
export function useEmailDeliveryLogs(
  params?: ListDeliveryLogsParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: emailTemplatesKeys.deliveryLogs(params as Record<string, unknown>),
    queryFn: ({ signal }) => listDeliveryLogs(params, signal),
    enabled: options?.enabled ?? true,
  });
}

// Suppressions
/**
 * React hook for email suppressions.
 * @param params - Input parameter.
 * @param options - Input parameter.
 */
export function useEmailSuppressions(
  params?: ListSuppressionsParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: emailTemplatesKeys.suppressions(params as Record<string, unknown>),
    queryFn: ({ signal }) => listSuppressions(params, signal),
    enabled: options?.enabled ?? true,
  });
}

/**
 * React hook for create suppression.
 * @param options - Input parameter.
 */
export function useCreateSuppression(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateSuppressionInput) => createSuppression(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailTemplatesKeys.suppressions() });
      toast.success("Recipient added to suppression list");
      options?.onSuccess?.();
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Failed to suppress email";
      toast.error(msg);
    },
  });
}

/** React hook for delete suppression. */
export function useDeleteSuppression() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteSuppression(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailTemplatesKeys.suppressions() });
      toast.success("Recipient removed from suppression list");
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Failed to remove suppression";
      toast.error(msg);
    },
  });
}
