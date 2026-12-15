import { api } from "@/lib/api/http";
import { buildQueryString } from "@/lib/utils";

export interface PlatformWhatsAppAccount {
  id: string;
  tenantId?: string;
  tenantName?: string | null;
  tenantSlug?: string | null;
  wabaId: string;
  businessId?: string | null;
  displayName: string;
  connectionStatus: string;
  tokenExpiresAt?: string | null;
  connectedAt?: string | null;
  disconnectedAt?: string | null;
  createdAt: string;
}

export interface PlatformWhatsAppPhoneNumber {
  id: string;
  tenantId?: string;
  tenantName?: string | null;
  tenantSlug?: string | null;
  metaPhoneNumberId: string;
  displayPhoneNumber: string;
  verifiedName?: string | null;
  qualityRating?: string | null;
  messagingLimitTier?: string | null;
  isDefault?: boolean;
  status: string;
  createdAt: string;
}

export interface PlatformWhatsAppTemplate {
  id: string;
  tenantId?: string;
  tenantName?: string | null;
  tenantSlug?: string | null;
  name: string;
  category: "AUTHENTICATION" | "UTILITY" | "MARKETING";
  language: string;
  components?: Record<string, unknown>[];
  status: string;
  createdAt: string;
}

export interface PlatformWhatsAppMessage {
  id: string;
  tenantId?: string;
  tenantName?: string | null;
  tenantSlug?: string | null;
  toPhone?: string;
  messageType: string;
  bodyPreview?: string | null;
  body?: string | null;
  status?: string;
  internalStatus?: string;
  errorMessage?: string | null;
  sentAt?: string | null;
  createdAt: string;
}

export interface PlatformWhatsAppUsage {
  id: string;
  tenantId: string;
  tenantName?: string | null;
  tenantSlug?: string | null;
  category?: string | null;
  messageCount?: number;
  estimatedCostMinor?: number;
  currency?: string | null;
  periodStart?: string | null;
  createdAt: string;
  templateCategory: string;
  estimatedCost: string;
  actualCost: string | null;
  messageTimestamp: string;
}

export interface PlatformWhatsAppOperation {
  id: string;
  tenantId: string;
  tenantName: string | null;
  tenantSlug: string | null;
  createdAt: string;
  name?: string;
  displayName?: string | null;
  phoneNumber?: string;
  status?: string;
  unreadCount?: number;
  totalRecipients?: number;
  deliveredCount?: number;
  failedCount?: number;
}

export async function listCrossTenantWhatsAppOperations(
  resource: "conversations" | "campaigns" | "contacts",
  params: { page: number; limit: number; search?: string },
  signal?: AbortSignal,
) {
  return api.get<{ items: PlatformWhatsAppOperation[]; total: number }>(
    `/platform/whatsapp/tenants/${resource}${buildQueryString(params)}`,
    { signal },
  );
}

export interface ConnectPlatformWhatsAppInput {
  wabaId: string;
  businessId?: string;
  displayName: string;
  accessToken: string;
  metaPhoneNumberId?: string;
  displayPhoneNumber?: string;
  verifiedName?: string;
}

export interface CreatePlatformWhatsAppTemplateInput {
  name: string;
  category: "AUTHENTICATION" | "UTILITY" | "MARKETING";
  language?: string;
  components?: Record<string, unknown>[];
  status?: "DRAFT" | "APPROVED";
}

export interface SendPlatformWhatsAppMessageInput {
  toPhone: string;
  phoneNumberId?: string;
  templateId?: string;
  textBody?: string;
  templateVariables?: string[];
}

export async function getPlatformWhatsAppAccount(signal?: AbortSignal) {
  const res = await api.get<PlatformWhatsAppAccount | null>("/platform/whatsapp/account", {
    signal,
  });
  return res && "id" in res ? res : null;
}

export async function connectPlatformWhatsAppAccount(input: ConnectPlatformWhatsAppInput) {
  return api.post<PlatformWhatsAppAccount>("/platform/whatsapp/account/connect", input);
}

export async function disconnectPlatformWhatsAppAccount() {
  return api.post<{ disconnected: boolean }>("/platform/whatsapp/account/disconnect", {});
}

export async function listPlatformWhatsAppPhoneNumbers(signal?: AbortSignal) {
  const res = await api.get<PlatformWhatsAppPhoneNumber[]>("/platform/whatsapp/phone-numbers", {
    signal,
  });
  return Array.isArray(res) ? res : [];
}

export async function addPlatformWhatsAppPhoneNumber(input: {
  metaPhoneNumberId: string;
  displayPhoneNumber: string;
  verifiedName?: string;
  isDefault?: boolean;
}) {
  return api.post<PlatformWhatsAppPhoneNumber>("/platform/whatsapp/phone-numbers", input);
}

export async function listPlatformWhatsAppTemplates(
  params?: { page?: number; limit?: number; search?: string; status?: string },
  signal?: AbortSignal,
) {
  const qs = buildQueryString(params);
  return api.get<{ templates: PlatformWhatsAppTemplate[]; total: number }>(
    `/platform/whatsapp/templates${qs}`,
    { signal },
  );
}

export async function createPlatformWhatsAppTemplate(input: CreatePlatformWhatsAppTemplateInput) {
  return api.post<PlatformWhatsAppTemplate>("/platform/whatsapp/templates", input);
}

export async function deletePlatformWhatsAppTemplate(id: string) {
  return api.delete<{ success: boolean }>(`/platform/whatsapp/templates/${id}`);
}

export async function listPlatformWhatsAppMessages(
  params?: { page?: number; limit?: number; search?: string; status?: string },
  signal?: AbortSignal,
) {
  const qs = buildQueryString(params);
  return api.get<{ messages: PlatformWhatsAppMessage[]; total: number }>(
    `/platform/whatsapp/messages${qs}`,
    { signal },
  );
}

export async function sendPlatformWhatsAppMessage(input: SendPlatformWhatsAppMessageInput) {
  return api.post<PlatformWhatsAppMessage>("/platform/whatsapp/messages/send", input);
}

// Cross-tenant oversight
export async function listCrossTenantWhatsAppAccounts(
  params?: { page?: number; limit?: number; tenantId?: string; search?: string; status?: string },
  signal?: AbortSignal,
) {
  const qs = buildQueryString(params);
  return api.get<{ accounts: PlatformWhatsAppAccount[]; total: number }>(
    `/platform/whatsapp/tenants/accounts${qs}`,
    { signal },
  );
}

export async function disconnectCrossTenantWhatsAppAccount(tenantId: string) {
  return api.post<{ disconnected: boolean }>(
    `/platform/whatsapp/tenants/${tenantId}/disconnect`,
    {},
  );
}

export async function listCrossTenantWhatsAppPhoneNumbers(
  params?: { page?: number; limit?: number; tenantId?: string; search?: string },
  signal?: AbortSignal,
) {
  const qs = buildQueryString(params);
  return api.get<{ phoneNumbers: PlatformWhatsAppPhoneNumber[]; total: number }>(
    `/platform/whatsapp/tenants/phone-numbers${qs}`,
    { signal },
  );
}

export async function listCrossTenantWhatsAppTemplates(
  params?: { page?: number; limit?: number; tenantId?: string; search?: string; status?: string },
  signal?: AbortSignal,
) {
  const qs = buildQueryString(params);
  return api.get<{ templates: PlatformWhatsAppTemplate[]; total: number }>(
    `/platform/whatsapp/tenants/templates${qs}`,
    { signal },
  );
}

export async function listCrossTenantWhatsAppMessages(
  params?: { page?: number; limit?: number; tenantId?: string; search?: string; status?: string },
  signal?: AbortSignal,
) {
  const qs = buildQueryString(params);
  return api.get<{ messages: PlatformWhatsAppMessage[]; total: number }>(
    `/platform/whatsapp/tenants/messages${qs}`,
    { signal },
  );
}

export async function listCrossTenantWhatsAppUsage(
  params?: { page?: number; limit?: number; tenantId?: string },
  signal?: AbortSignal,
) {
  const qs = buildQueryString(params);
  return api.get<{ usage: PlatformWhatsAppUsage[]; total: number }>(
    `/platform/whatsapp/tenants/usage${qs}`,
    { signal },
  );
}
