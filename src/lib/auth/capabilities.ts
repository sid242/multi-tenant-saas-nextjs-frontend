"use client";

import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api/http";

export type PbacCapabilityLevel =
  boolean | "ALL" | "OWN" | "ASSIGNED" | "TEAM" | "DEPARTMENT" | "SHIFT" | "GEO" | "SCOPED";

export interface CapabilitiesPayload {
  tenantId: string;
  memberId: string | null;
  roles: string[];
  permissions: string[];
  pbac: Record<string, Record<string, PbacCapabilityLevel>>;
}

export function capabilitiesQueryKey(tenantId?: string | null) {
  return ["me", "capabilities", tenantId ?? "active"] as const;
}

export async function fetchMyCapabilities(signal?: AbortSignal): Promise<CapabilitiesPayload> {
  return api.get<CapabilitiesPayload>("/me/capabilities", { signal });
}

export function useCapabilities(tenantId?: string | null, enabled = true) {
  return useQuery({
    queryKey: capabilitiesQueryKey(tenantId),
    queryFn: ({ signal }) => fetchMyCapabilities(signal),
    enabled: enabled && tenantId !== null,
    staleTime: 60_000,
  });
}

export function hasPermissionKey(
  permissions: string[] | undefined,
  required: string | string[],
): boolean {
  if (!permissions) return false;
  if (permissions.includes("*")) return true;
  if (Array.isArray(required)) {
    return required.some((key) => permissions.includes(key));
  }
  return permissions.includes(required);
}

export function hasPbacCapability(
  capabilities: CapabilitiesPayload | undefined,
  resource: string,
  action: string,
): boolean {
  if (!capabilities) return false;
  if (capabilities.roles?.includes("OWNER")) return true;
  const level = capabilities.pbac?.[resource]?.[action];
  return Boolean(level);
}

export function usePermission(required: string | string[], tenantId?: string | null): boolean {
  const { data } = useCapabilities(tenantId);
  return hasPermissionKey(data?.permissions, required);
}

export function useCan(resource: string, action: string, tenantId?: string | null): boolean {
  const { data } = useCapabilities(tenantId);
  if (!data) return false;
  const rbacKey = `${resource}:${action}`;
  const hasRbac = hasPermissionKey(data.permissions, rbacKey);
  if (hasRbac) return true;
  return hasPbacCapability(data, resource, action);
}
