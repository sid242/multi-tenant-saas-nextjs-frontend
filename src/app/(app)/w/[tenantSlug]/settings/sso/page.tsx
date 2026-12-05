import type { Metadata } from "next";

import { TenantSsoCard } from "@/features/identity/sso";
import { TENANT_PERMISSIONS, TenantPermissionGate } from "@/features/tenants";

export const metadata: Metadata = {
  title: "SSO & SCIM Directory Sync",
};

/** Renders the tenant slug sso settings page component. */
export default function TenantSlugSsoSettingsPage() {
  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.TENANTS_UPDATE}>
      <div className="space-y-6">
        <TenantSsoCard />
      </div>
    </TenantPermissionGate>
  );
}
