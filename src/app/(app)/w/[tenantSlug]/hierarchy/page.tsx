"use client";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { HierarchyTreeView } from "@/features/hierarchy";
import { TenantPermissionGate } from "@/features/tenants";

/** Renders the tenant hierarchy page component. */
export default function TenantHierarchyPage() {
  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.HIERARCHY_READ}>
      <HierarchyTreeView />
    </TenantPermissionGate>
  );
}
