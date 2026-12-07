"use client";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { RecordAssignmentsPanel } from "@/features/assignments";
import { HierarchyTreeView } from "@/features/hierarchy";
import { TenantPermissionGate } from "@/features/tenants";

/** Renders the tenant hierarchy page component. */
export default function TenantHierarchyPage() {
  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.HIERARCHY_READ}>
      <div className="space-y-6">
        <HierarchyTreeView />
        <RecordAssignmentsPanel />
      </div>
    </TenantPermissionGate>
  );
}
