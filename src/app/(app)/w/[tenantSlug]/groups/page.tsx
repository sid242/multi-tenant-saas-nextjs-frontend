"use client";

import { TenantGroupsManager } from "@/features/access/user-groups";
import { TENANT_PERMISSIONS, TenantPermissionGate } from "@/features/tenants";

/** Renders the tenant groups page component. */
export default function TenantGroupsPage() {
  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.GROUPS_READ}>
      <TenantGroupsManager />
    </TenantPermissionGate>
  );
}
