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

/**
 * Lists sso domains.
 */
export async function listSsoDomains(tenantId: string, signal?: AbortSignal) {
  return z
    .array(ssoDomainSchema)
    .parse(await api.get<unknown>(`/tenants/${tenantId}/sso/domains`, { signal }));
}
/**
 * Handles claim sso domain.
 */
export async function claimSsoDomain(tenantId: string, domain: string) {
  return ssoDomainSchema.parse(
    await api.post<unknown>(`/tenants/${tenantId}/sso/domains`, { domain }),
  );
}
/**
 * Verifies sso domain.
 */
export async function verifySsoDomain(tenantId: string, domainId: string) {
  return ssoDomainSchema.parse(
    await api.post<unknown>(`/tenants/${tenantId}/sso/domains/${domainId}/verify`),
  );
}
/**
 * Removes sso domain.
 */
export async function removeSsoDomain(tenantId: string, domainId: string) {
  return api.delete<{ removed: boolean }>(`/tenants/${tenantId}/sso/domains/${domainId}`);
}

/**
 * Retrieves tenant sso config.
 */
export async function getTenantSsoConfig(
  tenantId: string,
  signal?: AbortSignal,
): Promise<TenantSsoConfig> {
  return api.get<TenantSsoConfig>(`/tenants/${tenantId}/sso`, { signal });
}

/**
 * Updates tenant sso config.
 */
export async function updateTenantSsoConfig(
  tenantId: string,
  input: UpdateTenantSsoConfigInput,
): Promise<TenantSsoConfig> {
  return api.put<TenantSsoConfig>(`/tenants/${tenantId}/sso`, input);
}

/**
 * Handles test sso connection.
 */
export async function testSsoConnection(
  tenantId: string,
  input: TestSsoConnectionInput,
): Promise<{ success: boolean; message: string; details?: Record<string, unknown> }> {
  return api.post<{ success: boolean; message: string; details?: Record<string, unknown> }>(
    `/tenants/${tenantId}/sso/test`,
    input,
  );
}

/**
 * Turns the signed-in owner's password break-glass access on or off.
 */
export async function setSsoBreakGlass(
  tenantId: string,
  enabled: boolean,
): Promise<{ enabled: boolean }> {
  return api.put<{ enabled: boolean }>(`/tenants/${tenantId}/sso/break-glass`, { enabled });
}

/**
 * Lists scim tokens.
 */
export async function listScimTokens(tenantId: string, signal?: AbortSignal): Promise<ScimToken[]> {
  return api.get<ScimToken[]>(`/tenants/${tenantId}/scim/tokens`, { signal });
}

/**
 * Creates scim token.
 */
export async function createScimToken(
  tenantId: string,
  input: CreateScimTokenInput,
): Promise<CreateScimTokenResponse> {
  return api.post<CreateScimTokenResponse>(`/tenants/${tenantId}/scim/tokens`, input);
}

/**
 * Rotates scim token.
 */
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

/**
 * Revokes scim token.
 */
export async function revokeScimToken(
  tenantId: string,
  tokenId: string,
): Promise<{ success: boolean; message: string }> {
  return api.delete<{ success: boolean; message: string }>(
    `/tenants/${tenantId}/scim/tokens/${tokenId}`,
  );
}

/**
 * Handles lookup sso.
 */
export async function lookupSso(email: string): Promise<SsoLookupResponse> {
  return authApi.post<SsoLookupResponse>("/sso/lookup", { email });
}

/**
 * Handles initiate sso.
 */
export async function initiateSso(params: {
  email?: string;
  tenantId?: string;
  tenantSlug?: string;
  returnTo?: string;
}): Promise<{ redirectUrl: string; providerType: string }> {
  const qs = buildQueryString(params);
  return authApi.get<{ redirectUrl: string; providerType: string }>(`/sso/initiate${qs}`);
}
