"use client";

import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api/http";
import { useTenantUrl } from "@/lib/tenancy/context";

export type PbacCapabilityLevel =
  boolean | "ALL" | "OWN" | "ASSIGNED" | "TEAM" | "DEPARTMENT" | "SHIFT" | "GEO" | "SCOPED";

export interface CapabilitiesPayload {
  tenantId: string;
  memberId: string | null;
  roles: string[];
  permissions: string[];
  pbac: Record<string, Record<string, PbacCapabilityLevel>>;
}

/**
 * Handles capabilities query key.
 * @param tenantId - Input parameter.
 */
export function capabilitiesQueryKey(tenantId?: string | null) {
  return ["me", "capabilities", tenantId ?? "active"] as const;
}

/**
 * Fetches my capabilities.
 * @param signal - Input parameter.
 */
export async function fetchMyCapabilities(signal?: AbortSignal): Promise<CapabilitiesPayload> {
  return api.get<CapabilitiesPayload>("/me/capabilities", { signal });
}

/**
 * React hook for capabilities.
 * @param tenantId - Input parameter.
 * @param enabled - Input parameter.
 */
export function useCapabilities(tenantId?: string | null, enabled = true) {
  const tenantUrl = useTenantUrl();
  return useQuery({
    queryKey: capabilitiesQueryKey(tenantId ?? tenantUrl?.slug),
    queryFn: ({ signal }) => fetchMyCapabilities(signal),
    enabled: enabled && tenantId !== null,
    staleTime: 60_000,
  });
}

/**
 * Checks whether permission key.
 * @param permissions - Input parameter.
 * @param required - Input parameter.
 */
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

/**
 * Checks whether pbac capability.
 * @param capabilities - Input parameter.
 * @param resource - Input parameter.
 * @param action - Input parameter.
 */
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

/**
 * React hook for permission.
 * @param required - Input parameter.
 * @param tenantId - Input parameter.
 */
export function usePermission(required: string | string[], tenantId?: string | null): boolean {
  const { data } = useCapabilities(tenantId);
  return hasPermissionKey(data?.permissions, required);
}

/**
 * React hook for can.
 * @param resource - Input parameter.
 * @param action - Input parameter.
 * @param tenantId - Input parameter.
 */
export function useCan(resource: string, action: string, tenantId?: string | null): boolean {
  const { data } = useCapabilities(tenantId);
  return hasResourceCapability(data, resource, action);
}

/** Governed resources require PBAC in addition to each surface's separate RBAC gate. */
export function hasResourceCapability(
  data: CapabilitiesPayload | undefined,
  resource: string,
  action: string,
): boolean {
  if (!data) return false;
  if (
    [
      "leads",
      "files",
      "groups",
      "addresses",
      "reports",
      "email-templates",
      "email-delivery-logs",
      "email-suppressions",
      "api-keys",
      "webhooks",
      "support-tickets",
      "onboarding",
      "chat",
      "members",
      "invitations",
      "audit",
      "billing",
      "tenants",
      "roles",
      "policies",
      "org",
      "whatsapp-templates",
      "whatsapp-campaigns",
      "whatsapp-conversations",
      "whatsapp-usage",
      "whatsapp-accounts",
      "whatsapp-contacts",
      "analytics",
      "activity",
      "usage",
    ].includes(resource)
  )
    return hasPbacCapability(data, resource, action);
  return (
    hasPermissionKey(data.permissions, `${resource}:${action}`) ||
    hasPbacCapability(data, resource, action)
  );
}
