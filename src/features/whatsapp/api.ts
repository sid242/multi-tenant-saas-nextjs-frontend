import { z } from "zod";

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

export async function getWhatsAppOverview(signal?: AbortSignal) {
  return z
    .object({ unreadCount: z.number().int().nonnegative() })
    .parse(await api.get<unknown>("/tenant/whatsapp/overview", { signal }));
}

/**
 * Retrieves WhatsApp account.
 */
export const getWhatsAppAccount = async (signal?: AbortSignal): Promise<WhatsAppAccount | null> => {
  const res = await api.get<WhatsAppAccount | { message?: string } | null>(
    "/tenant/whatsapp/accounts",
    { signal },
  );
  if (!res || !("id" in res) || !res.id) return null;
  return res;
};

/**
 * Creates onboarding session.
 */
export const createOnboardingSession = (wabaId?: string) =>
  api.post<{ state: string; appId?: string; configId?: string; graphVersion: string }>(
    "/tenant/whatsapp/onboarding/session",
    wabaId ? { wabaId } : {},
  );

/**
 * Handles complete onboarding.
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
 * Disconnects WhatsApp account.
 */
export const disconnectWhatsAppAccount = (accountId: string) =>
  api.delete<{ success: boolean }>(`/tenant/whatsapp/accounts/${accountId}`);

/** Handles refresh WhatsApp account. */
export const refreshWhatsAppAccount = () =>
  api.post<{ success: boolean; count: number }>("/tenant/whatsapp/accounts/refresh", {});

/**
 * Retrieves WhatsApp phone numbers.
 */
export const getWhatsAppPhoneNumbers = (signal?: AbortSignal) =>
  api.get<WhatsAppPhoneNumber[]>("/tenant/whatsapp/phone-numbers", { signal });

/**
 * Updates WhatsApp phone number.
 */
export const updateWhatsAppPhoneNumber = (
  id: string,
  data: { isEnabled?: boolean; isDefault?: boolean },
) => api.patch<WhatsAppPhoneNumber[]>(`/tenant/whatsapp/phone-numbers/${id}`, data);

/**
 * Retrieves WhatsApp templates.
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
 * Retrieves WhatsApp template.
 */
export const getWhatsAppTemplate = (id: string, signal?: AbortSignal) =>
  api.get<WhatsAppTemplate>(`/tenant/whatsapp/templates/${id}`, { signal });

/**
 * Creates WhatsApp template.
 */
export const createWhatsAppTemplate = (data: {
  name: string;
  category: string;
  language?: string;
  components: Record<string, unknown>[];
}) => api.post<WhatsAppTemplate>("/tenant/whatsapp/templates", data);

/**
 * Updates WhatsApp template.
 */
export const updateWhatsAppTemplate = (
  id: string,
  data: {
    category?: string;
    components?: Record<string, unknown>[];
  },
) => api.patch<WhatsAppTemplate>(`/tenant/whatsapp/templates/${id}`, data);

/**
 * Handles submit WhatsApp template.
 */
export const submitWhatsAppTemplate = (id: string) =>
  api.post<WhatsAppTemplate>(`/tenant/whatsapp/templates/${id}/submit`, {});

/** Synchronizes WhatsApp templates. */
export const syncWhatsAppTemplates = () =>
  api.post<{ success: boolean; count: number }>("/tenant/whatsapp/templates/sync", {});

/**
 * Deletes WhatsApp template.
 */
export const deleteWhatsAppTemplate = (id: string) =>
  api.delete<{ success: boolean }>(`/tenant/whatsapp/templates/${id}`);

/**
 * Sends WhatsApp template message.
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
 * Sends WhatsApp text message.
 */
export const sendWhatsAppTextMessage = (data: {
  phoneNumberId?: string;
  to: string;
  text: string;
}) => api.post<WhatsAppMessage>("/tenant/whatsapp/messages/text", data);

/**
 * Handles presign WhatsApp attachment.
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
 * Sends WhatsApp media message.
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
 * Retrieves WhatsApp message attachments.
 */
export const getWhatsAppMessageAttachments = (messageId: string, signal?: AbortSignal) =>
  api.get<WhatsAppAttachment[]>(`/tenant/whatsapp/messages/${messageId}/attachments`, { signal });

/**
 * Retrieves WhatsApp attachment download url.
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
 * Retrieves WhatsApp messages.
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
 * Retrieves WhatsApp conversations.
 */
export const getWhatsAppConversations = (status?: string, signal?: AbortSignal) => {
  const qs = status ? `?status=${status}` : "";
  return api.get<WhatsAppConversation[]>(`/tenant/whatsapp/conversations${qs}`, { signal });
};

/**
 * Retrieves WhatsApp conversation messages.
 */
export const getWhatsAppConversationMessages = (conversationId: string, signal?: AbortSignal) =>
  api.get<WhatsAppMessage[]>(`/tenant/whatsapp/conversations/${conversationId}/messages`, {
    signal,
  });

/**
 * Handles reply to WhatsApp conversation.
 */
export const replyToWhatsAppConversation = (conversationId: string, text: string) =>
  api.post<WhatsAppMessage>(`/tenant/whatsapp/conversations/${conversationId}/reply`, { text });

/**
 * Assigns WhatsApp conversation.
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
 * Retrieves WhatsApp campaigns.
 */
export const getWhatsAppCampaigns = (signal?: AbortSignal) =>
  api.get<WhatsAppCampaign[]>("/tenant/whatsapp/campaigns", { signal });

/**
 * Creates WhatsApp campaign.
 */
export const createWhatsAppCampaign = (data: {
  name: string;
  templateId: string;
  phoneNumberId?: string;
  recipients: Array<{ phoneNumber: string; displayName?: string }>;
}) => api.post<WhatsAppCampaign>("/tenant/whatsapp/campaigns", data);

/**
 * Handles schedule WhatsApp campaign.
 */
export const scheduleWhatsAppCampaign = (id: string, scheduledAt?: string) =>
  api.post<WhatsAppCampaign>(`/tenant/whatsapp/campaigns/${id}/schedule`, { scheduledAt });

/**
 * Cancels WhatsApp campaign.
 */
export const cancelWhatsAppCampaign = (id: string) =>
  api.post<WhatsAppCampaign>(`/tenant/whatsapp/campaigns/${id}/cancel`, {});

/**
 * Retrieves WhatsApp contacts.
 */
export const getWhatsAppContacts = (search?: string, signal?: AbortSignal) => {
  const qs = search ? `?search=${encodeURIComponent(search)}` : "";
  return api.get<WhatsAppContact[]>(`/tenant/whatsapp/contacts${qs}`, { signal });
};

/**
 * Updates WhatsApp contact consent.
 */
export const updateWhatsAppContactConsent = (
  contactId: string,
  data: { purpose: string; status: "OPTED_IN" | "OPTED_OUT" },
) => api.patch<WhatsAppContactConsent>(`/tenant/whatsapp/contacts/${contactId}/consent`, data);

/**
 * Retrieves WhatsApp usage summary.
 */
export const getWhatsAppUsageSummary = (signal?: AbortSignal) =>
  api.get<WhatsAppUsageSummary>("/tenant/whatsapp/usage/summary", { signal });

/**
 * Retrieves WhatsApp usage messages.
 */
export const getWhatsAppUsageMessages = (limit = 50, signal?: AbortSignal) =>
  api.get<WhatsAppUsageRecord[]>(`/tenant/whatsapp/usage/messages?limit=${limit}`, { signal });
