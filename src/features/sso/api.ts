import { z } from "zod";

import { api, authApi } from "@/lib/api/http";
import { buildQueryString } from "@/lib/utils";

import { ssoDomainSchema } from "./schemas";
import type {
  CreateScimTokenInput,
  CreateScimTokenResponse,
  ScimToken,
  SsoLookupResponse,
  TenantSsoConfig,
  TestSsoConnectionInput,
  UpdateTenantSsoConfigInput,
} from "./types";

export async function listSsoDomains(tenantId: string, signal?: AbortSignal) {
  return z
    .array(ssoDomainSchema)
    .parse(await api.get<unknown>(`/tenants/${tenantId}/sso/domains`, { signal }));
}
export async function claimSsoDomain(tenantId: string, domain: string) {
  return ssoDomainSchema.parse(
    await api.post<unknown>(`/tenants/${tenantId}/sso/domains`, { domain }),
  );
}
export async function verifySsoDomain(tenantId: string, domainId: string) {
  return ssoDomainSchema.parse(
    await api.post<unknown>(`/tenants/${tenantId}/sso/domains/${domainId}/verify`),
  );
}
export async function removeSsoDomain(tenantId: string, domainId: string) {
  return api.delete<{ removed: boolean }>(`/tenants/${tenantId}/sso/domains/${domainId}`);
}

export async function getTenantSsoConfig(
  tenantId: string,
  signal?: AbortSignal,
): Promise<TenantSsoConfig> {
  return api.get<TenantSsoConfig>(`/tenants/${tenantId}/sso`, { signal });
}

export async function updateTenantSsoConfig(
  tenantId: string,
  input: UpdateTenantSsoConfigInput,
): Promise<TenantSsoConfig> {
  return api.put<TenantSsoConfig>(`/tenants/${tenantId}/sso`, input);
}

export async function testSsoConnection(
  tenantId: string,
  input: TestSsoConnectionInput,
): Promise<{ success: boolean; message: string; details?: Record<string, unknown> }> {
  return api.post<{ success: boolean; message: string; details?: Record<string, unknown> }>(
    `/tenants/${tenantId}/sso/test`,
    input,
  );
}

export async function listScimTokens(tenantId: string, signal?: AbortSignal): Promise<ScimToken[]> {
  return api.get<ScimToken[]>(`/tenants/${tenantId}/scim/tokens`, { signal });
}

export async function createScimToken(
  tenantId: string,
  input: CreateScimTokenInput,
): Promise<CreateScimTokenResponse> {
  return api.post<CreateScimTokenResponse>(`/tenants/${tenantId}/scim/tokens`, input);
}

export async function rotateScimToken(
  tenantId: string,
  tokenId: string,
  input: { expiresInDays?: number },
): Promise<CreateScimTokenResponse> {
  return api.post<CreateScimTokenResponse>(
    `/tenants/${tenantId}/scim/tokens/${tokenId}/rotate`,
    input,
  );
}

export async function revokeScimToken(
  tenantId: string,
  tokenId: string,
): Promise<{ success: boolean; message: string }> {
  return api.delete<{ success: boolean; message: string }>(
    `/tenants/${tenantId}/scim/tokens/${tokenId}`,
  );
}

export async function lookupSso(email: string): Promise<SsoLookupResponse> {
  return authApi.post<SsoLookupResponse>("/sso/lookup", { email });
}

export async function initiateSso(params: {
  email?: string;
  tenantId?: string;
  tenantSlug?: string;
  returnTo?: string;
}): Promise<{ redirectUrl: string; providerType: string }> {
  const qs = buildQueryString(params);
  return authApi.get<{ redirectUrl: string; providerType: string }>(`/sso/initiate${qs}`);
}
