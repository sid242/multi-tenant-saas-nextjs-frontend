"use client";

import type { ReactNode } from "react";

import { hasPbacCapability, hasPermissionKey, useCapabilities } from "@/lib/auth/capabilities";

export interface CanProps {
  /** RBAC permission key or keys (e.g. "departments:create") */
  do?: string | string[];
  /** PBAC resource name (e.g. "leads") */
  resource?: string;
  /** PBAC action name (e.g. "create") */
  action?: string;
  /** Optional explicit tenant ID; defaults to active tenant */
  tenantId?: string | null;
  /** Optional fallback rendered when not permitted */
  fallback?: ReactNode;
  children: ReactNode;
}

/** Renders the can component. */
export function Can({
  do: permission,
  resource,
  action,
  tenantId,
  fallback = null,
  children,
}: CanProps) {
  const { data, isLoading } = useCapabilities(tenantId);

  // Fail-closed during loading
  if (isLoading || !data) {
    return <>{fallback}</>;
  }

  let allowed = Boolean(permission || (resource && action));
  if (permission) {
    allowed = hasPermissionKey(data.permissions, permission);
  }
  if (resource && action) {
    allowed = allowed && hasPbacCapability(data, resource, action);
  }

  return <>{allowed ? children : fallback}</>;
}
