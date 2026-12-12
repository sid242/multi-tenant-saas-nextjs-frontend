import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createScimToken,
  getTenantSsoConfig,
  listScimTokens,
  lookupSso,
  revokeScimToken,
  rotateScimToken,
  setSsoBreakGlass,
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
 * React hook for the owner break-glass switch.
 */
export function useSetSsoBreakGlass(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) => {
      if (!tenantId) throw new Error("Workspace is required");
      return setSsoBreakGlass(tenantId, enabled);
    },
    onSuccess: () => {
      if (tenantId) return queryClient.invalidateQueries({ queryKey: ssoKeys.config(tenantId) });
    },
  });
}

/**
 * React hook for test sso connection.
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
