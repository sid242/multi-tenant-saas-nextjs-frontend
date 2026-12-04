import type { Metadata } from "next";

import { WorkspaceAddressBook } from "@/features/addresses";
import { WorkspaceDataCard } from "@/features/privacy";
import { TENANT_PERMISSIONS, TenantPermissionGate, TenantSettingsCard } from "@/features/tenants";

export const metadata: Metadata = {
  title: "Workspace Settings",
};

/** Renders the workspace settings page component. */
export default function WorkspaceSettingsPage() {
  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.TENANTS_READ}>
      <div className="space-y-6">
        <TenantSettingsCard />
        <TenantPermissionGate permission={TENANT_PERMISSIONS.ADDRESSES_READ} hideInsteadOfBanner>
          <WorkspaceAddressBook />
        </TenantPermissionGate>
        <WorkspaceDataCard />
      </div>
    </TenantPermissionGate>
  );
}
