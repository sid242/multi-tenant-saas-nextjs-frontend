"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { claimSsoDomain, listSsoDomains, removeSsoDomain, verifySsoDomain } from "./api";
import { ssoKeys } from "./keys";

/**
 * Handles sso domains query options.
 * @param tenantId - Input parameter.
 */
export const ssoDomainsQueryOptions = (tenantId: string) =>
  queryOptions({
    queryKey: ssoKeys.domains(tenantId),
    queryFn: ({ signal }) => listSsoDomains(tenantId, signal),
  });
/**
 * React hook for sso domains.
 * @param tenantId - Input parameter.
 */
export const useSsoDomains = (tenantId: string) => useQuery(ssoDomainsQueryOptions(tenantId));
/**
 * React hook for sso domain mutation.
 * @param tenantId - Input parameter.
 */
export function useSsoDomainMutation(tenantId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (
      operation: { action: "claim"; domain: string } | { action: "verify" | "remove"; id: string },
    ) => {
      if (operation.action === "claim") return claimSsoDomain(tenantId, operation.domain);
      if (operation.action === "verify") return verifySsoDomain(tenantId, operation.id);
      return removeSsoDomain(tenantId, operation.id);
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ssoKeys.domains(tenantId) });
    },
  });
}
