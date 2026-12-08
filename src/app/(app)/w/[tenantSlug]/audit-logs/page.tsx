"use client";

import { PageHeader } from "@/components/molecules/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { AuditLogsTable } from "@/features/audit";
import { useTenantSubscription } from "@/features/plans";
import { TENANT_PERMISSIONS, TenantPermissionGate, useActiveTenant } from "@/features/tenants";

function WorkspaceAuditTrail() {
  const { activeTenantId } = useActiveTenant();
  const { data: subscription } = useTenantSubscription();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit trail & security logs"
        description="Inspect activity, compare changes, and verify the audit chain."
      />
      {activeTenantId ? (
        <AuditLogsTable
          tenantId={activeTenantId}
          isExportAllowed={subscription?.auditExportAllowed === true}
        />
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </div>
  );
}
export default function AuditLogsPage() {
  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.AUDIT_READ}>
      <WorkspaceAuditTrail />
    </TenantPermissionGate>
  );
}
