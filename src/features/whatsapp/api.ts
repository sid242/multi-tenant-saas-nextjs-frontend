import { api } from "@/lib/api/http";

import type {
  WhatsAppAccount,
  WhatsAppAttachment,
  WhatsAppCampaign,
  WhatsAppContact,
  WhatsAppContactConsent,
  WhatsAppConversation,
  WhatsAppMessage,
  WhatsAppPhoneNumber,
  WhatsAppTemplate,
  WhatsAppUsageRecord,
  WhatsAppUsageSummary,
} from "./types";

/**
 * Retrieves whats app account.
 * @param signal - Input parameter.
 */
export const getWhatsAppAccount = (signal?: AbortSignal) =>
  api.get<WhatsAppAccount | null>("/tenant/whatsapp/accounts", { signal });

/**
 * Creates onboarding session.
 * @param wabaId - Input parameter.
 */
export const createOnboardingSession = (wabaId?: string) =>
  api.post<{ state: string; appId?: string; configId?: string; graphVersion: string }>(
    "/tenant/whatsapp/onboarding/session",
    wabaId ? { wabaId } : {},
  );

/**
 * Handles complete onboarding.
 * @param data - Input parameter.
 */
export const completeOnboarding = (data: {
  departmentId?: string | null;
  shiftId?: string | null;
  state: string;
  code?: string;
  accessToken?: string;
  wabaId: string;
  displayName?: string;
}) =>
  api.post<{ accountId: string; wabaId: string; phoneNumbersCount: number }>(
    "/tenant/whatsapp/onboarding/complete",
    data,
  );

/**
 * Disconnects whats app account.
 * @param accountId - Input parameter.
 */
export const disconnectWhatsAppAccount = (accountId: string) =>
  api.delete<{ success: boolean }>(`/tenant/whatsapp/accounts/${accountId}`);

/** Handles refresh whats app account. */
export const refreshWhatsAppAccount = () =>
  api.post<{ success: boolean; count: number }>("/tenant/whatsapp/accounts/refresh", {});

/**
 * Retrieves whats app phone numbers.
 * @param signal - Input parameter.
 */
export const getWhatsAppPhoneNumbers = (signal?: AbortSignal) =>
  api.get<WhatsAppPhoneNumber[]>("/tenant/whatsapp/phone-numbers", { signal });

/**
 * Updates whats app phone number.
 * @param id - Input parameter.
 * @param data - Input parameter.
 */
export const updateWhatsAppPhoneNumber = (
  id: string,
  data: { isEnabled?: boolean; isDefault?: boolean },
) => api.patch<WhatsAppPhoneNumber[]>(`/tenant/whatsapp/phone-numbers/${id}`, data);

/**
 * Retrieves whats app templates.
 * @param params - Input parameter.
 * @param signal - Input parameter.
 */
export const getWhatsAppTemplates = (
  params?: { category?: string; status?: string; search?: string },
  signal?: AbortSignal,
) => {
  const query = new URLSearchParams();
  if (params?.category) query.set("category", params.category);
  if (params?.status) query.set("status", params.status);
  if (params?.search) query.set("search", params.search);
  const qs = query.toString();
  return api.get<{ items: WhatsAppTemplate[]; total: number }>(
    `/tenant/whatsapp/templates${qs ? `?${qs}` : ""}`,
    { signal },
  );
};

/**
 * Retrieves whats app template.
 * @param id - Input parameter.
 * @param signal - Input parameter.
 */
export const getWhatsAppTemplate = (id: string, signal?: AbortSignal) =>
  api.get<WhatsAppTemplate>(`/tenant/whatsapp/templates/${id}`, { signal });

/**
 * Creates whats app template.
 * @param data - Input parameter.
 */
export const createWhatsAppTemplate = (data: {
  name: string;
  category: string;
  language?: string;
  components: Record<string, unknown>[];
}) => api.post<WhatsAppTemplate>("/tenant/whatsapp/templates", data);

/**
 * Updates whats app template.
 * @param id - Input parameter.
 * @param data - Input parameter.
 */
export const updateWhatsAppTemplate = (
  id: string,
  data: {
    category?: string;
    components?: Record<string, unknown>[];
  },
) => api.patch<WhatsAppTemplate>(`/tenant/whatsapp/templates/${id}`, data);

/**
 * Handles submit whats app template.
 * @param id - Input parameter.
 */
export const submitWhatsAppTemplate = (id: string) =>
  api.post<WhatsAppTemplate>(`/tenant/whatsapp/templates/${id}/submit`, {});

/** Synchronizes whats app templates. */
export const syncWhatsAppTemplates = () =>
  api.post<{ success: boolean; count: number }>("/tenant/whatsapp/templates/sync", {});

/**
 * Deletes whats app template.
 * @param id - Input parameter.
 */
export const deleteWhatsAppTemplate = (id: string) =>
  api.delete<{ success: boolean }>(`/tenant/whatsapp/templates/${id}`);

/**
 * Sends whats app template message.
 * @param data - Input parameter.
 */
export const sendWhatsAppTemplateMessage = (data: {
  phoneNumberId?: string;
  to: string;
  template: {
    name: string;
    language?: string;
    components?: unknown[];
  };
}) => api.post<WhatsAppMessage>("/tenant/whatsapp/messages/template", data);

/**
 * Sends whats app text message.
 * @param data - Input parameter.
 */
export const sendWhatsAppTextMessage = (data: {
  phoneNumberId?: string;
  to: string;
  text: string;
}) => api.post<WhatsAppMessage>("/tenant/whatsapp/messages/text", data);

/**
 * Handles presign whats app attachment.
 * @param data - Input parameter.
 */
export const presignWhatsAppAttachment = (data: {
  conversationId?: string;
  to?: string;
  mimeType: string;
  filename: string;
  sizeBytes: number;
}) =>
  api.post<{
    id: string;
    key: string;
    filename: string;
    mimeType: string;
    sizeBytes: number;
    uploadUrl: string;
    fields: Record<string, string>;
  }>("/tenant/whatsapp/messages/attachments/presign", data);

/**
 * Sends whats app media message.
 * @param data - Input parameter.
 */
export const sendWhatsAppMediaMessage = (data: {
  phoneNumberId?: string;
  to: string;
  media: {
    type: "image" | "document" | "video" | "audio" | "sticker";
    id?: string;
    link?: string;
    attachmentKey?: string;
    caption?: string;
    filename?: string;
  };
}) => api.post<WhatsAppMessage>("/tenant/whatsapp/messages/media", data);

/**
 * Retrieves whats app message attachments.
 * @param messageId - Input parameter.
 * @param signal - Input parameter.
 */
export const getWhatsAppMessageAttachments = (messageId: string, signal?: AbortSignal) =>
  api.get<WhatsAppAttachment[]>(`/tenant/whatsapp/messages/${messageId}/attachments`, { signal });

/**
 * Retrieves whats app attachment download url.
 * @param messageId - Input parameter.
 * @param attachmentId - Input parameter.
 * @param signal - Input parameter.
 */
export const getWhatsAppAttachmentDownloadUrl = (
  messageId: string,
  attachmentId: string,
  signal?: AbortSignal,
) =>
  api.get<{ downloadUrl: string; attachment: WhatsAppAttachment; expiresIn: number }>(
    `/tenant/whatsapp/messages/${messageId}/attachments/${attachmentId}/download`,
    { signal },
  );

/**
 * Retrieves whats app messages.
 * @param params - Input parameter.
 * @param signal - Input parameter.
 */
export const getWhatsAppMessages = (
  params?: { conversationId?: string; contactId?: string; limit?: number },
  signal?: AbortSignal,
) => {
  const query = new URLSearchParams();
  if (params?.conversationId) query.set("conversationId", params.conversationId);
  if (params?.contactId) query.set("contactId", params.contactId);
  if (params?.limit) query.set("limit", String(params.limit));
  const qs = query.toString();
  return api.get<WhatsAppMessage[]>(`/tenant/whatsapp/messages${qs ? `?${qs}` : ""}`, { signal });
};

/**
 * Retrieves whats app conversations.
 * @param status - Input parameter.
 * @param signal - Input parameter.
 */
export const getWhatsAppConversations = (status?: string, signal?: AbortSignal) => {
  const qs = status ? `?status=${status}` : "";
  return api.get<WhatsAppConversation[]>(`/tenant/whatsapp/conversations${qs}`, { signal });
};

/**
 * Retrieves whats app conversation messages.
 * @param conversationId - Input parameter.
 * @param signal - Input parameter.
 */
export const getWhatsAppConversationMessages = (conversationId: string, signal?: AbortSignal) =>
  api.get<WhatsAppMessage[]>(`/tenant/whatsapp/conversations/${conversationId}/messages`, {
    signal,
  });

/**
 * Handles reply to whats app conversation.
 * @param conversationId - Input parameter.
 * @param text - Input parameter.
 */
export const replyToWhatsAppConversation = (conversationId: string, text: string) =>
  api.post<WhatsAppMessage>(`/tenant/whatsapp/conversations/${conversationId}/reply`, { text });

/**
 * Assigns whats app conversation.
 * @param conversationId - Input parameter.
 * @param assigneeId - Input parameter.
 * @param options - Input parameter.
 */
export const assignWhatsAppConversation = (
  conversationId: string,
  assigneeId: string | null,
  options?: { asMemberId?: boolean },
) =>
  api.patch<WhatsAppConversation>(
    `/tenant/whatsapp/conversations/${conversationId}/assignment`,
    options?.asMemberId ? { assignedMemberId: assigneeId } : { staffId: assigneeId },
  );

/**
 * Retrieves whats app campaigns.
 * @param signal - Input parameter.
 */
export const getWhatsAppCampaigns = (signal?: AbortSignal) =>
  api.get<WhatsAppCampaign[]>("/tenant/whatsapp/campaigns", { signal });

/**
 * Creates whats app campaign.
 * @param data - Input parameter.
 */
export const createWhatsAppCampaign = (data: {
  name: string;
  templateId: string;
  phoneNumberId?: string;
  recipients: Array<{ phoneNumber: string; displayName?: string }>;
}) => api.post<WhatsAppCampaign>("/tenant/whatsapp/campaigns", data);

/**
 * Handles schedule whats app campaign.
 * @param id - Input parameter.
 * @param scheduledAt - Input parameter.
 */
export const scheduleWhatsAppCampaign = (id: string, scheduledAt?: string) =>
  api.post<WhatsAppCampaign>(`/tenant/whatsapp/campaigns/${id}/schedule`, { scheduledAt });

/**
 * Cancels whats app campaign.
 * @param id - Input parameter.
 */
export const cancelWhatsAppCampaign = (id: string) =>
  api.post<WhatsAppCampaign>(`/tenant/whatsapp/campaigns/${id}/cancel`, {});

/**
 * Retrieves whats app contacts.
 * @param search - Input parameter.
 * @param signal - Input parameter.
 */
export const getWhatsAppContacts = (search?: string, signal?: AbortSignal) => {
  const qs = search ? `?search=${encodeURIComponent(search)}` : "";
  return api.get<WhatsAppContact[]>(`/tenant/whatsapp/contacts${qs}`, { signal });
};

/**
 * Updates whats app contact consent.
 * @param contactId - Input parameter.
 * @param data - Input parameter.
 */
export const updateWhatsAppContactConsent = (
  contactId: string,
  data: { purpose: string; status: "OPTED_IN" | "OPTED_OUT" },
) => api.patch<WhatsAppContactConsent>(`/tenant/whatsapp/contacts/${contactId}/consent`, data);

/**
 * Retrieves whats app usage summary.
 * @param signal - Input parameter.
 */
export const getWhatsAppUsageSummary = (signal?: AbortSignal) =>
  api.get<WhatsAppUsageSummary>("/tenant/whatsapp/usage/summary", { signal });

/**
 * Retrieves whats app usage messages.
 * @param limit - Input parameter.
 * @param signal - Input parameter.
 */
export const getWhatsAppUsageMessages = (limit = 50, signal?: AbortSignal) =>
  api.get<WhatsAppUsageRecord[]>(`/tenant/whatsapp/usage/messages?limit=${limit}`, { signal });
