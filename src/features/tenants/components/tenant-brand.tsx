"use client";

import Link from "next/link";

import { useTenantHref } from "@/lib/tenancy";
import { cn } from "@/lib/utils";

import { useActiveTenant, useTenantContext } from "../queries";
import { TenantLogo } from "./tenant-logo";

interface TenantBrandProps {
  className?: string;
  showIconOnly?: boolean;
}

/**
 * Clickable brand header linking to /dashboard, displaying the active tenant's dynamic logo.
 */
export function TenantBrand({ className, showIconOnly = false }: TenantBrandProps) {
  const tenantHref = useTenantHref();
  const { activeTenant } = useActiveTenant();
  const { data: tenantContext } = useTenantContext(activeTenant?.id, {
    enabled: Boolean(activeTenant?.id),
  });
  const branding = tenantContext?.branding;

  return (
    <Link
      href={tenantHref("/dashboard")}
      className={cn(
        "flex items-center gap-2.5 font-semibold tracking-tight transition-opacity hover:opacity-85",
        className,
      )}
      aria-label={`${branding?.companyName || activeTenant?.name || "Workspace"} Home`}
    >
      <TenantLogo
        variant={showIconOnly ? "icon" : "full"}
        showName={!showIconOnly}
        tenant={activeTenant}
        branding={branding}
      />
    </Link>
  );
}
