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
 * @param tenantId - Input parameter.
 * @param signal - Input parameter.
 */
export async function listSsoDomains(tenantId: string, signal?: AbortSignal) {
  return z
    .array(ssoDomainSchema)
    .parse(await api.get<unknown>(`/tenants/${tenantId}/sso/domains`, { signal }));
}
/**
 * Handles claim sso domain.
 * @param tenantId - Input parameter.
 * @param domain - Input parameter.
 */
export async function claimSsoDomain(tenantId: string, domain: string) {
  return ssoDomainSchema.parse(
    await api.post<unknown>(`/tenants/${tenantId}/sso/domains`, { domain }),
  );
}
/**
 * Verifies sso domain.
 * @param tenantId - Input parameter.
 * @param domainId - Input parameter.
 */
export async function verifySsoDomain(tenantId: string, domainId: string) {
  return ssoDomainSchema.parse(
    await api.post<unknown>(`/tenants/${tenantId}/sso/domains/${domainId}/verify`),
  );
}
/**
 * Removes sso domain.
 * @param tenantId - Input parameter.
 * @param domainId - Input parameter.
 */
export async function removeSsoDomain(tenantId: string, domainId: string) {
  return api.delete<{ removed: boolean }>(`/tenants/${tenantId}/sso/domains/${domainId}`);
}

/**
 * Retrieves tenant sso config.
 * @param tenantId - Input parameter.
 * @param signal - Input parameter.
 */
export async function getTenantSsoConfig(
  tenantId: string,
  signal?: AbortSignal,
): Promise<TenantSsoConfig> {
  return api.get<TenantSsoConfig>(`/tenants/${tenantId}/sso`, { signal });
}

/**
 * Updates tenant sso config.
 * @param tenantId - Input parameter.
 * @param input - Input parameter.
 */
export async function updateTenantSsoConfig(
  tenantId: string,
  input: UpdateTenantSsoConfigInput,
): Promise<TenantSsoConfig> {
  return api.put<TenantSsoConfig>(`/tenants/${tenantId}/sso`, input);
}

/**
 * Handles test sso connection.
 * @param tenantId - Input parameter.
 * @param input - Input parameter.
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
 * Lists scim tokens.
 * @param tenantId - Input parameter.
 * @param signal - Input parameter.
 */
export async function listScimTokens(tenantId: string, signal?: AbortSignal): Promise<ScimToken[]> {
  return api.get<ScimToken[]>(`/tenants/${tenantId}/scim/tokens`, { signal });
}

/**
 * Creates scim token.
 * @param tenantId - Input parameter.
 * @param input - Input parameter.
 */
export async function createScimToken(
  tenantId: string,
  input: CreateScimTokenInput,
): Promise<CreateScimTokenResponse> {
  return api.post<CreateScimTokenResponse>(`/tenants/${tenantId}/scim/tokens`, input);
}

/**
 * Rotates scim token.
 * @param tenantId - Input parameter.
 * @param tokenId - Input parameter.
 * @param input - Input parameter.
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
 * @param tenantId - Input parameter.
 * @param tokenId - Input parameter.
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
 * @param email - Input parameter.
 */
export async function lookupSso(email: string): Promise<SsoLookupResponse> {
  return authApi.post<SsoLookupResponse>("/sso/lookup", { email });
}

/**
 * Handles initiate sso.
 * @param params - Input parameter.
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
