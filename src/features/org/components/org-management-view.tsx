"use client";

import { useMemo, useState } from "react";
import { Building2Icon, ClockIcon, PencilIcon, ShieldCheckIcon, Trash2Icon } from "lucide-react";

import { Can } from "@/components/auth/can";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { KpiStatCard } from "@/components/molecules/kpi-stat-card";
import { DataTable } from "@/components/organisms/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Typography } from "@/components/ui/typography";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { RecordAssignmentsPanel } from "@/features/assignments";
import { usePermission } from "@/lib/auth/capabilities";
import { useDebouncedValue, usePersistedTab } from "@/lib/hooks";

import {
  useCreateDepartment,
  useCreateShift,
  useDeleteDepartment,
  useDeleteShift,
  useDepartmentPage,
  useDepartments,
  useOrgSummary,
  useShiftPage,
  useShifts,
  useUpdateDepartment,
  useUpdateShift,
} from "../queries";
import type { Department, Shift } from "../types";
import { MemberScopesPanel } from "./member-scopes-panel";
import { DepartmentForm, ShiftForm } from "./org-record-form";
import { TenantGeoAccessPanel } from "./tenant-geo-access-panel";

type RecordAction =
  | { kind: "editDepartment"; department: Department }
  | { kind: "editShift"; shift: Shift }
  | { kind: "deleteDepartment"; department: Department }
  | { kind: "deleteShift"; shift: Shift }
  | null;

/** Renders the org management view component. */
export function OrgManagementView() {
  const canReadDepartments = usePermission(TENANT_PERMISSIONS.DEPARTMENTS_READ);
  const canReadShifts = usePermission(TENANT_PERMISSIONS.SHIFTS_READ);
  const canReadScopes = usePermission(TENANT_PERMISSIONS.MEMBER_SCOPES_READ);
  const canReadHierarchy = usePermission(TENANT_PERMISSIONS.HIERARCHY_READ);
  const orgTabs = useMemo(
    () => [
      {
        value: "departments" as const,
        labelPrefix: "Departments",
        icon: Building2Icon,
        allowed: canReadDepartments,
      },
      {
        value: "shifts" as const,
        labelPrefix: "Shifts",
        icon: ClockIcon,
        allowed: canReadShifts,
      },
      {
        value: "scopes" as const,
        labelPrefix: "Member Scopes",
        icon: ShieldCheckIcon,
        allowed: canReadScopes,
      },
      {
        value: "geo" as const,
        labelPrefix: "Workspace Geo Access",
        icon: undefined,
        allowed: canReadScopes,
      },
      {
        value: "assignments" as const,
        labelPrefix: "Record assignments",
        icon: undefined,
        allowed: canReadHierarchy,
      },
    ],
    [canReadDepartments, canReadShifts, canReadScopes, canReadHierarchy],
  );
  const visibleTabs = orgTabs.filter((tab) => tab.allowed);
  const allowedTabIds = visibleTabs.map((tab) => tab.value);
  const [activeTab, setActiveTab] = usePersistedTab({
    defaultTab: "departments",
    allowedTabs: allowedTabIds,
    storageKey: "org_active_tab",
  });

  const [filters, setFilters] = useState({
    search: "",
    departmentPage: 1,
    shiftPage: 1,
    pageSize: 20,
  });
  const search = useDebouncedValue(filters.search, 200);
  const departmentPage = useDepartmentPage(
    {
      search: search || undefined,
      page: filters.departmentPage,
      limit: filters.pageSize,
    },
    { enabled: canReadDepartments },
  );
  const shiftPage = useShiftPage(
    {
      search: search || undefined,
      page: filters.shiftPage,
      limit: filters.pageSize,
    },
    { enabled: canReadShifts },
  );
  const { data: departments = [] } = useDepartments({ enabled: canReadDepartments });
  const { data: shifts = [] } = useShifts({ enabled: canReadShifts });
  const { data: summary } = useOrgSummary();

  const createDept = useCreateDepartment();
  const deleteDept = useDeleteDepartment();
  const updateDept = useUpdateDepartment();
  const createShift = useCreateShift();
  const deleteShift = useDeleteShift();
  const updateShift = useUpdateShift();
  const [action, setAction] = useState<RecordAction>(null);

  const deptById = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments]);

  const confirmDelete = async () => {
    if (action?.kind === "deleteDepartment") await deleteDept.mutateAsync(action.department.id);
    if (action?.kind === "deleteShift") await deleteShift.mutateAsync(action.shift.id);
    setAction(null);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Typography variant="h1">Organization &amp; Shifts</Typography>
        <Typography variant="muted">
          Configure workspace departments and work shifts used for member scopes and policy rules.
          Shift hours describe schedules; they do not restrict access.
        </Typography>
      </div>

      {summary && (
        <div aria-label="Organization counts" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {(
            [
              ["Departments", summary.departmentCount],
              ["Shifts", summary.shiftCount],
              ["Unassigned members", summary.unassignedMembers],
              ["Active organization policies", summary.scopedPolicies],
            ] as const
          ).map(([label, count]) =>
            count === null ? null : (
              <KpiStatCard key={label} label={label} value={count.toLocaleString()} />
            ),
          )}
        </div>
      )}

      <Input
        type="search"
        aria-label="Search organization records"
        placeholder="Search departments or shifts"
        value={filters.search}
        onChange={(event) =>
          setFilters((previous) => ({
            ...previous,
            search: event.target.value,
            departmentPage: 1,
            shiftPage: 1,
          }))
        }
      />
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          {visibleTabs.map(({ value, labelPrefix, icon: Icon }) => {
            const label =
              value === "departments"
                ? `${labelPrefix} (${departments.length})`
                : value === "shifts"
                  ? `${labelPrefix} (${shifts.length})`
                  : labelPrefix;
            return (
              <TabsTrigger key={value} value={value} className={Icon ? "gap-2" : undefined}>
                {Icon && <Icon className="h-4 w-4" />}
                {label}
              </TabsTrigger>
            );
          })}
        </TabsList>

        {canReadDepartments && (
          <TabsContent value="departments" className="space-y-4">
            <Can do={TENANT_PERMISSIONS.DEPARTMENTS_CREATE}>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Add Department</CardTitle>
                  <CardDescription>Create a top-level or nested department.</CardDescription>
                </CardHeader>
                <CardContent>
                  <DepartmentForm
                    departments={departments}
                    pending={createDept.isPending}
                    onSubmit={async (input) => {
                      await createDept.mutateAsync(input);
                    }}
                  />
                </CardContent>
              </Card>
            </Can>

            <Card>
              <CardContent className="pt-6">
                {departmentPage.isError ? (
                  <ErrorState
                    message="Could not load organization records."
                    onRetry={() => void departmentPage.refetch()}
                  />
                ) : (
                  <DataTable
                    label="org management view"
                    rows={departmentPage.data?.items ?? []}
                    getRowId={(dept) => String(dept.id)}
                    loading={departmentPage.isLoading}
                    pagination={{
                      currentPage: filters.departmentPage,
                      totalPages: Math.ceil((departmentPage.data?.total ?? 0) / filters.pageSize),
                      totalItems: departmentPage.data?.total ?? 0,
                      pageSize: filters.pageSize,
                      onPageChange: (page) =>
                        setFilters((previous) => ({ ...previous, departmentPage: page })),
                      onPageSizeChange: (pageSize) =>
                        setFilters((previous) => ({
                          ...previous,
                          pageSize,
                          departmentPage: 1,
                          shiftPage: 1,
                        })),
                    }}
                    emptyState={
                      <EmptyState
                        title="No records to display"
                        description={
                          <>
                            {filters.search.trim()
                              ? `No departments matching "${filters.search.trim()}".`
                              : "No departments configured yet."}
                          </>
                        }
                      />
                    }
                    columns={[
                      {
                        id: "field-0",
                        heading: <>Name</>,
                        className: "font-medium",
                        cell: (dept) => {
                          return <>{dept.name}</>;
                        },
                      },
                      {
                        id: "field-1",
                        heading: <>Code</>,
                        cell: (dept) => {
                          return (
                            <>{dept.code ? <Badge variant="outline">{dept.code}</Badge> : "—"}</>
                          );
                        },
                      },
                      {
                        id: "field-2",
                        heading: <>Parent</>,
                        cell: (dept) => {
                          return <>{dept.parentId ? (deptById.get(dept.parentId) ?? "—") : "—"}</>;
                        },
                      },
                      {
                        id: "field-3",
                        heading: <>Actions</>,
                        className: "text-right",
                        cell: (dept) => {
                          return (
                            <>
                              <Can do={TENANT_PERMISSIONS.DEPARTMENTS_DELETE}>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() =>
                                    setAction({ kind: "deleteDepartment", department: dept })
                                  }
                                  disabled={deleteDept.isPending}
                                  aria-label={`Archive ${dept.name}`}
                                >
                                  <Trash2Icon className="text-destructive h-4 w-4" />
                                </Button>
                              </Can>
                              <Can do={TENANT_PERMISSIONS.DEPARTMENTS_UPDATE}>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() =>
                                    setAction({ kind: "editDepartment", department: dept })
                                  }
                                  aria-label={`Edit ${dept.name}`}
                                >
                                  <PencilIcon className="size-4" />
                                </Button>
                              </Can>
                            </>
                          );
                        },
                      },
                    ]}
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {canReadShifts && (
          <TabsContent value="shifts" className="space-y-4">
            <Can do={TENANT_PERMISSIONS.SHIFTS_CREATE}>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Add Shift</CardTitle>
                  <CardDescription>
                    Shift hours are descriptive and do not restrict access.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ShiftForm
                    pending={createShift.isPending}
                    onSubmit={async (input) => {
                      await createShift.mutateAsync(input);
                    }}
                  />
                </CardContent>
              </Card>
            </Can>

            <Card>
              <CardContent className="pt-6">
                {shiftPage.isError ? (
                  <ErrorState
                    message="Could not load organization records."
                    onRetry={() => void shiftPage.refetch()}
                  />
                ) : (
                  <DataTable
                    label="org management view"
                    rows={shiftPage.data?.items ?? []}
                    getRowId={(shift) => String(shift.id)}
                    loading={shiftPage.isLoading}
                    pagination={{
                      currentPage: filters.shiftPage,
                      totalPages: Math.ceil((shiftPage.data?.total ?? 0) / filters.pageSize),
                      totalItems: shiftPage.data?.total ?? 0,
                      pageSize: filters.pageSize,
                      onPageChange: (page) =>
                        setFilters((previous) => ({ ...previous, shiftPage: page })),
                      onPageSizeChange: (pageSize) =>
                        setFilters((previous) => ({
                          ...previous,
                          pageSize,
                          departmentPage: 1,
                          shiftPage: 1,
                        })),
                    }}
                    emptyState={
                      <EmptyState
                        title="No records to display"
                        description={
                          <>
                            {filters.search.trim()
                              ? `No shifts matching "${filters.search.trim()}".`
                              : "No shifts configured yet."}
                          </>
                        }
                      />
                    }
                    columns={[
                      {
                        id: "field-0",
                        heading: <>Name</>,
                        className: "font-medium",
                        cell: (shift) => {
                          return <>{shift.name}</>;
                        },
                      },
                      {
                        id: "field-1",
                        heading: <>Hours</>,
                        cell: (shift) => {
                          return (
                            <>
                              {shift.startTime} – {shift.endTime}
                            </>
                          );
                        },
                      },
                      {
                        id: "field-2",
                        heading: <>Timezone</>,
                        cell: (shift) => {
                          return (
                            <>
                              <Badge variant="secondary">{shift.timezone}</Badge>
                            </>
                          );
                        },
                      },
                      {
                        id: "field-3",
                        heading: <>Actions</>,
                        className: "text-right",
                        cell: (shift) => {
                          return (
                            <>
                              <Can do={TENANT_PERMISSIONS.SHIFTS_DELETE}>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setAction({ kind: "deleteShift", shift })}
                                  disabled={deleteShift.isPending}
                                  aria-label={`Delete ${shift.name}`}
                                >
                                  <Trash2Icon className="text-destructive h-4 w-4" />
                                </Button>
                              </Can>
                              <Can do={TENANT_PERMISSIONS.SHIFTS_UPDATE}>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setAction({ kind: "editShift", shift })}
                                  aria-label={`Edit ${shift.name}`}
                                >
                                  <PencilIcon className="size-4" />
                                </Button>
                              </Can>
                            </>
                          );
                        },
                      },
                    ]}
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {canReadScopes && (
          <>
            <TabsContent value="scopes" className="space-y-4">
              <MemberScopesPanel />
            </TabsContent>
            <TabsContent value="geo" className="space-y-4">
              <TenantGeoAccessPanel />
            </TabsContent>
          </>
        )}
        {canReadHierarchy && (
          <TabsContent value="assignments">
            <RecordAssignmentsPanel />
          </TabsContent>
        )}
      </Tabs>
      <Dialog
        open={Boolean(action)}
        onOpenChange={(open) => {
          if (!open) setAction(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {action?.kind === "editDepartment"
                ? "Edit department"
                : action?.kind === "editShift"
                  ? "Edit shift"
                  : action?.kind === "deleteDepartment"
                    ? "Archive department?"
                    : "Delete shift?"}
            </DialogTitle>
            <DialogDescription>
              {action?.kind === "deleteDepartment"
                ? `Archive ${action.department.name}? Existing member scopes and records may be affected.`
                : action?.kind === "deleteShift"
                  ? `Delete ${action.shift.name}? Existing member scopes and records may be affected.`
                  : "Update the organization record."}
            </DialogDescription>
          </DialogHeader>
          {action?.kind === "editDepartment" && (
            <DepartmentForm
              key={action.department.id}
              compact
              department={action.department}
              departments={departments}
              pending={updateDept.isPending}
              onCancel={() => setAction(null)}
              onSubmit={async (input) => {
                await updateDept.mutateAsync({ id: action.department.id, input });
                setAction(null);
              }}
            />
          )}
          {action?.kind === "editShift" && (
            <ShiftForm
              key={action.shift.id}
              compact
              shift={action.shift}
              pending={updateShift.isPending}
              onCancel={() => setAction(null)}
              onSubmit={async (input) => {
                await updateShift.mutateAsync({ id: action.shift.id, input });
                setAction(null);
              }}
            />
          )}
          {(action?.kind === "deleteDepartment" || action?.kind === "deleteShift") && (
            <DialogFooter>
              <Button variant="outline" onClick={() => setAction(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => void confirmDelete()}
                disabled={deleteDept.isPending || deleteShift.isPending}
              >
                {action.kind === "deleteDepartment" ? "Archive department" : "Delete shift"}
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
