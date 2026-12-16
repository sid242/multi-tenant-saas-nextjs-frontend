"use client";

import { useMemo } from "react";

import { PageHeader } from "@/components/molecules/page-header";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { TENANT_PATHS } from "@/config/routes";
import { TaskWorkspaceView, tenantTaskApi, useTaskFormOptions } from "@/features/tasks";
import { hasTenantPermission, TenantPermissionGate, useTenantContext } from "@/features/tenants";
import { useTenantHref } from "@/lib/tenancy/context";

export default function TenantTasksPage() {
  const { data: context } = useTenantContext();
  const tenantHref = useTenantHref();
  const scopeId = context?.tenant?.id ?? "";
  const canRead = hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.TASKS_READ);
  const canAssign = hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.TASKS_ASSIGN);
  const formOptionsQuery = useTaskFormOptions(tenantTaskApi, scopeId, canRead);

  const assigneeOptions = useMemo(
    () =>
      (formOptionsQuery.data?.members ?? []).map((m) => ({
        id: m.id,
        label: m.name || m.email || m.id.slice(0, 8),
      })),
    [formOptionsQuery.data?.members],
  );

  const departmentOptions = useMemo(
    () => formOptionsQuery.data?.departments ?? [],
    [formOptionsQuery.data?.departments],
  );

  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.TASKS_READ}>
      <div className="space-y-6">
        <PageHeader
          title="Tasks"
          description="Create, assign, track, and schedule workspace tasks."
        />
        <TaskWorkspaceView
          taskApi={tenantTaskApi}
          scopeId={scopeId}
          calendarHref={tenantHref(TENANT_PATHS.CALENDAR)}
          assigneeOptions={assigneeOptions}
          departmentOptions={departmentOptions}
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
