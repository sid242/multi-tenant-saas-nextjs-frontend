import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";

import * as api from "./api";
import { whatsappKeys } from "./keys";

/** Handles whats app account query options. */
export const whatsAppAccountQueryOptions = () =>
  queryOptions({
    queryKey: whatsappKeys.account(),
    queryFn: ({ signal }) => api.getWhatsAppAccount(signal),
  });

/** Handles whats app phone numbers query options. */
export const whatsAppPhoneNumbersQueryOptions = () =>
  queryOptions({
    queryKey: whatsappKeys.phoneNumbers(),
    queryFn: ({ signal }) => api.getWhatsAppPhoneNumbers(signal),
  });

/**
 * Handles whats app templates query options.
 * @param params - Input parameter.
 */
export const whatsAppTemplatesQueryOptions = (params?: {
  category?: string;
  status?: string;
  search?: string;
}) =>
  queryOptions({
    queryKey: whatsappKeys.templates(params),
    queryFn: ({ signal }) => api.getWhatsAppTemplates(params, signal),
  });

/**
 * Handles whats app template query options.
 * @param id - Input parameter.
 */
export const whatsAppTemplateQueryOptions = (id: string) =>
  queryOptions({
    queryKey: whatsappKeys.template(id),
    queryFn: ({ signal }) => api.getWhatsAppTemplate(id, signal),
    enabled: Boolean(id),
  });

/**
 * Handles whats app conversations query options.
 * @param status - Input parameter.
 */
export const whatsAppConversationsQueryOptions = (status?: string) =>
  queryOptions({
    queryKey: whatsappKeys.conversations(status),
    queryFn: ({ signal }) => api.getWhatsAppConversations(status, signal),
    refetchInterval: 60_000,
  });

/**
 * Handles whats app conversation messages query options.
 * @param conversationId - Input parameter.
 */
export const whatsAppConversationMessagesQueryOptions = (conversationId?: string) =>
  queryOptions({
    queryKey: whatsappKeys.conversationMessages(conversationId || ""),
    queryFn: ({ signal }) =>
      conversationId
        ? api.getWhatsAppConversationMessages(conversationId, signal)
        : Promise.resolve([]),
    enabled: Boolean(conversationId),
    refetchInterval: 60_000,
  });

/**
 * Handles whats app messages query options.
 * @param filters - Input parameter.
 */
export const whatsAppMessagesQueryOptions = (filters?: { limit?: number }) =>
  queryOptions({
    queryKey: whatsappKeys.messages(filters),
    queryFn: ({ signal }) => api.getWhatsAppMessages(filters, signal),
  });

/** Handles whats app campaigns query options. */
export const whatsAppCampaignsQueryOptions = () =>
  queryOptions({
    queryKey: whatsappKeys.campaigns(),
    queryFn: ({ signal }) => api.getWhatsAppCampaigns(signal),
  });

/**
 * Handles whats app contacts query options.
 * @param search - Input parameter.
 */
export const whatsAppContactsQueryOptions = (search?: string) =>
  queryOptions({
    queryKey: whatsappKeys.contacts(search),
    queryFn: ({ signal }) => api.getWhatsAppContacts(search, signal),
  });

/** Handles whats app usage summary query options. */
export const whatsAppUsageSummaryQueryOptions = () =>
  queryOptions({
    queryKey: whatsappKeys.usageSummary(),
    queryFn: ({ signal }) => api.getWhatsAppUsageSummary(signal),
  });

/**
 * Handles whats app usage messages query options.
 * @param limit - Input parameter.
 */
export const whatsAppUsageMessagesQueryOptions = (limit = 50) =>
  queryOptions({
    queryKey: whatsappKeys.usageMessages(limit),
    queryFn: ({ signal }) => api.getWhatsAppUsageMessages(limit, signal),
  });

// --- Mutation Hooks ---

/** React hook for complete onboarding mutation. */
export function useCompleteOnboardingMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.completeOnboarding,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: whatsappKeys.account() });
      queryClient.invalidateQueries({ queryKey: whatsappKeys.phoneNumbers() });
    },
  });
}

/** React hook for disconnect account mutation. */
export function useDisconnectAccountMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.disconnectWhatsAppAccount,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: whatsappKeys.all });
    },
  });
}

/** React hook for update phone number mutation. */
export function useUpdatePhoneNumberMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: { isEnabled?: boolean; isDefault?: boolean };
    }) => api.updateWhatsAppPhoneNumber(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: whatsappKeys.phoneNumbers() }),
  });
}

/** React hook for create template mutation. */
export function useCreateTemplateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.createWhatsAppTemplate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: whatsappKeys.templates() });
    },
  });
}

/** React hook for update template mutation. */
export function useUpdateTemplateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: { category?: string; components?: Record<string, unknown>[] };
    }) => api.updateWhatsAppTemplate(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: whatsappKeys.templates() });
    },
  });
}

/** React hook for submit template mutation. */
export function useSubmitTemplateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.submitWhatsAppTemplate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: whatsappKeys.templates() });
    },
  });
}

/** React hook for sync templates mutation. */
export function useSyncTemplatesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.syncWhatsAppTemplates,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: whatsappKeys.templates() });
    },
  });
}

/** React hook for delete template mutation. */
export function useDeleteTemplateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.deleteWhatsAppTemplate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: whatsappKeys.templates() });
    },
  });
}

/** React hook for send template message mutation. */
export function useSendTemplateMessageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.sendWhatsAppTemplateMessage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: whatsappKeys.messages() });
      queryClient.invalidateQueries({ queryKey: whatsappKeys.conversations() });
      queryClient.invalidateQueries({ queryKey: whatsappKeys.usageSummary() });
    },
  });
}

/** React hook for send text message mutation. */
export function useSendTextMessageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.sendWhatsAppTextMessage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: whatsappKeys.messages() });
      queryClient.invalidateQueries({ queryKey: whatsappKeys.conversations() });
    },
  });
}

/**
 * React hook for reply conversation mutation.
 * @param conversationId - Input parameter.
 */
export function useReplyConversationMutation(conversationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => api.replyToWhatsAppConversation(conversationId, text),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: whatsappKeys.conversationMessages(conversationId),
      });
      queryClient.invalidateQueries({ queryKey: whatsappKeys.conversations() });
    },
  });
}

/** React hook for create campaign mutation. */
export function useCreateCampaignMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.createWhatsAppCampaign,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: whatsappKeys.campaigns() });
    },
  });
}

/** React hook for schedule campaign mutation. */
export function useScheduleCampaignMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, scheduledAt }: { id: string; scheduledAt?: string }) =>
      api.scheduleWhatsAppCampaign(id, scheduledAt),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: whatsappKeys.campaigns() });
    },
  });
}

/** React hook for cancel campaign mutation. */
export function useCancelCampaignMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.cancelWhatsAppCampaign,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: whatsappKeys.campaigns() });
    },
  });
}

/** React hook for update consent mutation. */
export function useUpdateConsentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      contactId,
      data,
    }: {
      contactId: string;
      data: { purpose: string; status: "OPTED_IN" | "OPTED_OUT" };
    }) => api.updateWhatsAppContactConsent(contactId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: whatsappKeys.contacts() });
    },
  });
}
