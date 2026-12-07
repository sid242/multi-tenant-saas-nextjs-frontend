"use client";

import { useMemo, useState } from "react";
import { Building2Icon, ClockIcon, PencilIcon, ShieldCheckIcon, Trash2Icon } from "lucide-react";

import { Can } from "@/components/auth/can";
import { KpiStatCard } from "@/components/molecules/kpi-stat-card";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { RecordAssignmentsPanel } from "@/features/assignments";

import {
  useCreateDepartment,
  useCreateShift,
  useDeleteDepartment,
  useDeleteShift,
  useDepartments,
  useOrgSummary,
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
  const { data: departments = [], isLoading: deptsLoading } = useDepartments();
  const { data: shifts = [], isLoading: shiftsLoading } = useShifts();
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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Organization &amp; Shifts</h1>
        <p className="text-muted-foreground text-sm">
          Configure workspace departments and work shifts used for member scopes and policy rules.
          Shift hours describe schedules; they do not restrict access.
        </p>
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

      <Tabs defaultValue="departments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="departments" className="gap-2">
            <Building2Icon className="h-4 w-4" />
            Departments ({departments.length})
          </TabsTrigger>
          <TabsTrigger value="shifts" className="gap-2">
            <ClockIcon className="h-4 w-4" />
            Shifts ({shifts.length})
          </TabsTrigger>
          <TabsTrigger value="scopes" className="gap-2">
            <ShieldCheckIcon className="h-4 w-4" />
            Member Scopes
          </TabsTrigger>
          <TabsTrigger value="geo" className="gap-2">
            Workspace Geo Access
          </TabsTrigger>
          <Can do={TENANT_PERMISSIONS.HIERARCHY_READ}>
            <TabsTrigger value="assignments">Record assignments</TabsTrigger>
          </Can>
        </TabsList>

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
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Parent</TableHead>
                    <TableHead className="w-20 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deptsLoading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-muted-foreground text-center">
                        Loading departments...
                      </TableCell>
                    </TableRow>
                  ) : departments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-muted-foreground text-center">
                        No departments configured yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    departments.map((dept) => (
                      <TableRow key={dept.id}>
                        <TableCell className="font-medium">{dept.name}</TableCell>
                        <TableCell>
                          {dept.code ? <Badge variant="outline">{dept.code}</Badge> : "—"}
                        </TableCell>
                        <TableCell>
                          {dept.parentId ? (deptById.get(dept.parentId) ?? "—") : "—"}
                        </TableCell>
                        <TableCell className="text-right">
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
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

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
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Hours</TableHead>
                    <TableHead>Timezone</TableHead>
                    <TableHead className="w-20 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shiftsLoading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-muted-foreground text-center">
                        Loading shifts...
                      </TableCell>
                    </TableRow>
                  ) : shifts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-muted-foreground text-center">
                        No shifts configured yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    shifts.map((shift) => (
                      <TableRow key={shift.id}>
                        <TableCell className="font-medium">{shift.name}</TableCell>
                        <TableCell>
                          {shift.startTime} – {shift.endTime}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{shift.timezone}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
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
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="scopes" className="space-y-4">
          <Can do={TENANT_PERMISSIONS.MEMBER_SCOPES_READ}>
            <MemberScopesPanel />
          </Can>
        </TabsContent>
        <TabsContent value="geo" className="space-y-4">
          <Can do={TENANT_PERMISSIONS.MEMBER_SCOPES_READ}>
            <TenantGeoAccessPanel />
          </Can>
        </TabsContent>
        <TabsContent value="assignments">
          <RecordAssignmentsPanel />
        </TabsContent>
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
