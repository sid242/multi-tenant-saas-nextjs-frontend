"use client";

import { useMemo } from "react";

import { PageHeader } from "@/components/molecules/page-header";
import { PLATFORM_ROUTES } from "@/config/routes";
import {
  hasPlatformPermission,
  PLATFORM_PERMISSION_KEYS,
  PlatformPermissionGate,
  usePlatformMe,
  useStaffList,
} from "@/features/platform";
import { platformTaskApi, TaskCalendarView } from "@/features/tasks";

export default function PlatformCalendarPage() {
  const { data: me } = usePlatformMe();
  const canReadStaff = hasPlatformPermission(me, PLATFORM_PERMISSION_KEYS.STAFF_READ);
  const canAssign = hasPlatformPermission(me, PLATFORM_PERMISSION_KEYS.TASKS_ASSIGN);
  const staffQuery = useStaffList({ page: 1, limit: 100 }, { enabled: canReadStaff && canAssign });

  const assigneeOptions = useMemo(
    () =>
      (staffQuery.data?.items ?? []).map((s) => ({
        id: s.id,
        label: s.displayName || s.email || s.id.slice(0, 8),
      })),
    [staffQuery.data?.items],
  );

  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.TASKS_READ}>
      <div className="space-y-6">
        <PageHeader
          title="Platform Calendar"
          description="Schedule, drag-and-drop, and track platform task deadlines."
        />
        <TaskCalendarView
          taskApi={platformTaskApi}
          scopeId="platform"
          listHref={PLATFORM_ROUTES.TASKS}
          assigneeOptions={assigneeOptions}
          canCreate={hasPlatformPermission(me, PLATFORM_PERMISSION_KEYS.TASKS_CREATE)}
          canUpdate={hasPlatformPermission(me, PLATFORM_PERMISSION_KEYS.TASKS_UPDATE)}
          canDelete={hasPlatformPermission(me, PLATFORM_PERMISSION_KEYS.TASKS_DELETE)}
          canAssign={canAssign}
          canComment={hasPlatformPermission(me, PLATFORM_PERMISSION_KEYS.TASKS_COMMENT)}
        />
      </div>
    </PlatformPermissionGate>
  );
}
