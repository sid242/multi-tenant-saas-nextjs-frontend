"use client";

import { useMemo } from "react";

import { PageHeader } from "@/components/molecules/page-header";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { TENANT_PATHS } from "@/config/routes";
import { TaskCalendarView, tenantTaskApi } from "@/features/tasks";
import {
  hasTenantPermission,
  TenantPermissionGate,
  useTenantContext,
  useTenantMembers,
} from "@/features/tenants";
import { useTenantHref } from "@/lib/tenancy/context";

export default function TenantCalendarPage() {
  const { data: context } = useTenantContext();
  const tenantHref = useTenantHref();
  const scopeId = context?.tenant?.id ?? "";
  const canReadMembers = hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.MEMBERS_READ);
  const canAssign = hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.TASKS_ASSIGN);
  const membersQuery = useTenantMembers(scopeId, {
    enabled: Boolean(scopeId) && canReadMembers && canAssign,
  });

  const assigneeOptions = useMemo(
    () =>
      (membersQuery.data ?? []).map((m) => ({
        id: m.id,
        label: m.name || m.email || m.id.slice(0, 8),
      })),
    [membersQuery.data],
  );

  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.TASKS_READ}>
      <div className="space-y-6">
        <PageHeader
          title="Task Calendar"
          description="Schedule, drag-and-drop, and track workspace task deadlines."
        />
        <TaskCalendarView
          taskApi={tenantTaskApi}
          scopeId={scopeId}
          listHref={tenantHref(TENANT_PATHS.TASKS)}
          assigneeOptions={assigneeOptions}
          canCreate={hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.TASKS_CREATE)}
          canUpdate={hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.TASKS_UPDATE)}
          canDelete={hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.TASKS_DELETE)}
          canAssign={canAssign}
          canComment={hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.TASKS_COMMENT)}
        />
      </div>
    </TenantPermissionGate>
  );
}
