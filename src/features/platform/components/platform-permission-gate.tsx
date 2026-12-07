"use client";

import type { ReactNode } from "react";
import Link from "next/link";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PLATFORM_ROUTES } from "@/config/routes";

import { hasPlatformPermission, PLATFORM_PERMISSION_KEYS } from "../permissions";
import { usePlatformMe } from "../queries";

interface PlatformPermissionGateProps {
  permission: string | string[];
  children: ReactNode;
  fallback?: ReactNode;
  hideInsteadOfBanner?: boolean;
}

/** Renders the platform permission gate component. */
export function PlatformPermissionGate({
  permission,
  children,
  fallback,
  hideInsteadOfBanner = false,
}: PlatformPermissionGateProps) {
  const { data: staff, isLoading } = usePlatformMe();

  if (isLoading) {
    if (hideInsteadOfBanner) return null;
    return (
      <div className="space-y-4 p-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const isAllowed = hasPlatformPermission(staff, permission);

  if (isAllowed) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  if (hideInsteadOfBanner) {
    return null;
  }

  const requiredLabel = Array.isArray(permission) ? permission.join(" or ") : permission;

  return (
    <AccessRestrictedState
      description={
        <>
          Your internal platform role (
          <strong>{staff?.roleName ?? staff?.roleKey ?? "Operator"}</strong>) does not have the{" "}
          <code className="bg-muted text-foreground rounded border px-1.5 py-0.5 font-mono text-xs">
            {requiredLabel}
          </code>{" "}
          permission required to inspect or administer this operational surface.
        </>
      }
      action={
        hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.TENANTS_READ) && (
          <Button asChild variant="outline">
            <Link href={PLATFORM_ROUTES.TENANTS}>Go to Workspaces</Link>
          </Button>
        )
      }
    />
  );
}
