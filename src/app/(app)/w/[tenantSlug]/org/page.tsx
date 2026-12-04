"use client";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { OrgManagementView } from "@/features/org";
import { TenantPermissionGate } from "@/features/tenants";

/** Renders the tenant org page component. */
export default function TenantOrgPage() {
  return (
    <TenantPermissionGate
      permission={[TENANT_PERMISSIONS.DEPARTMENTS_READ, TENANT_PERMISSIONS.SHIFTS_READ]}
    >
      <OrgManagementView />
    </TenantPermissionGate>
  );
}
