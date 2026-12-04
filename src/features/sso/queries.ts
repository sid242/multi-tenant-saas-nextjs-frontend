import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createScimToken,
  getTenantSsoConfig,
  listScimTokens,
  lookupSso,
  revokeScimToken,
  rotateScimToken,
  testSsoConnection,
  updateTenantSsoConfig,
} from "./api";
import { ssoKeys } from "./keys";
import type {
  CreateScimTokenInput,
  TestSsoConnectionInput,
  UpdateTenantSsoConfigInput,
} from "./types";

/**
 * React hook for tenant sso config.
 * @param tenantId - Input parameter.
 */
export function useTenantSsoConfig(tenantId?: string) {
  return useQuery({
    queryKey: tenantId ? ssoKeys.config(tenantId) : ssoKeys.all,
    queryFn: ({ signal }) => getTenantSsoConfig(tenantId!, signal),
    enabled: Boolean(tenantId),
    staleTime: 60 * 1000,
  });
}

/**
 * React hook for update tenant sso config.
 * @param tenantId - Input parameter.
 */
export function useUpdateTenantSsoConfig(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateTenantSsoConfigInput) => updateTenantSsoConfig(tenantId!, input),
    onSuccess: (data) => {
      if (tenantId) {
        queryClient.setQueryData(ssoKeys.config(tenantId), data);
      }
    },
  });
}

/**
 * React hook for test sso connection.
 * @param tenantId - Input parameter.
 */
export function useTestSsoConnection(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TestSsoConnectionInput) => testSsoConnection(tenantId!, input),
    onSettled: () => {
      if (tenantId) return queryClient.invalidateQueries({ queryKey: ssoKeys.config(tenantId) });
    },
  });
}

/**
 * React hook for scim tokens.
 * @param tenantId - Input parameter.
 */
export function useScimTokens(tenantId?: string) {
  return useQuery({
    queryKey: tenantId ? ssoKeys.tokens(tenantId) : ssoKeys.all,
    queryFn: ({ signal }) => listScimTokens(tenantId!, signal),
    enabled: Boolean(tenantId),
    staleTime: 30 * 1000,
  });
}

/**
 * React hook for create scim token.
 * @param tenantId - Input parameter.
 */
export function useCreateScimToken(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateScimTokenInput) => createScimToken(tenantId!, input),
    onSuccess: () => {
      if (tenantId) {
        queryClient.invalidateQueries({ queryKey: ssoKeys.tokens(tenantId) });
      }
    },
  });
}

/**
 * React hook for rotate scim token.
 * @param tenantId - Input parameter.
 */
export function useRotateScimToken(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ tokenId, expiresInDays }: { tokenId: string; expiresInDays?: number }) =>
      rotateScimToken(tenantId!, tokenId, { expiresInDays }),
    onSuccess: () => {
      if (tenantId) {
        queryClient.invalidateQueries({ queryKey: ssoKeys.tokens(tenantId) });
      }
    },
  });
}

/**
 * React hook for revoke scim token.
 * @param tenantId - Input parameter.
 */
export function useRevokeScimToken(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (tokenId: string) => revokeScimToken(tenantId!, tokenId),
    onSuccess: () => {
      if (tenantId) {
        queryClient.invalidateQueries({ queryKey: ssoKeys.tokens(tenantId) });
      }
    },
  });
}

/** React hook for sso lookup. */
export function useSsoLookup() {
  return useMutation({
    mutationFn: (email: string) => lookupSso(email),
  });
}
