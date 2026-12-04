"use client";

import * as React from "react";
import { Building2Icon, ClockIcon, PlusIcon, ShieldCheckIcon, Trash2Icon } from "lucide-react";

import { Can } from "@/components/auth/can";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

import {
  useCreateDepartment,
  useCreateShift,
  useDeleteDepartment,
  useDeleteShift,
  useDepartments,
  useShifts,
} from "../queries";
import { MemberScopesPanel } from "./member-scopes-panel";

/** Renders the org management view component. */
export function OrgManagementView() {
  const { data: departments = [], isLoading: deptsLoading } = useDepartments();
  const { data: shifts = [], isLoading: shiftsLoading } = useShifts();

  const createDept = useCreateDepartment();
  const deleteDept = useDeleteDepartment();
  const createShift = useCreateShift();
  const deleteShift = useDeleteShift();

  const [deptName, setDeptName] = React.useState("");
  const [deptCode, setDeptCode] = React.useState("");
  const [deptParentId, setDeptParentId] = React.useState<string>("NONE");

  const [shiftName, setShiftName] = React.useState("");
  const [shiftStart, setShiftStart] = React.useState("09:00");
  const [shiftEnd, setShiftEnd] = React.useState("18:00");
  const [shiftTimezone, setShiftTimezone] = React.useState("UTC");

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptName.trim()) return;
    await createDept.mutateAsync({
      name: deptName.trim(),
      code: deptCode.trim() || null,
      parentId: deptParentId === "NONE" ? null : deptParentId,
    });
    setDeptName("");
    setDeptCode("");
    setDeptParentId("NONE");
  };

  const handleCreateShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shiftName.trim()) return;
    await createShift.mutateAsync({
      name: shiftName.trim(),
      startTime: shiftStart,
      endTime: shiftEnd,
      timezone: shiftTimezone.trim() || "UTC",
    });
    setShiftName("");
  };

  const deptById = React.useMemo(
    () => new Map(departments.map((d) => [d.id, d.name])),
    [departments],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Organization &amp; Shifts</h1>
        <p className="text-muted-foreground text-sm">
          Configure workspace departments and work shifts used for member scopes and policy rules.
        </p>
      </div>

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
        </TabsList>

        <TabsContent value="departments" className="space-y-4">
          <Can do={TENANT_PERMISSIONS.DEPARTMENTS_CREATE}>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Add Department</CardTitle>
                <CardDescription>Create a top-level or nested department.</CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={handleCreateDept}
                  className="grid gap-4 sm:grid-cols-4 sm:items-end"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="dept-name">Name</Label>
                    <Input
                      id="dept-name"
                      value={deptName}
                      onChange={(e) => setDeptName(e.target.value)}
                      placeholder="Enterprise Sales"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="dept-code">Code</Label>
                    <Input
                      id="dept-code"
                      value={deptCode}
                      onChange={(e) => setDeptCode(e.target.value)}
                      placeholder="ENT-SLS"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Parent Department</Label>
                    <Select value={deptParentId} onValueChange={setDeptParentId}>
                      <SelectTrigger>
                        <SelectValue placeholder="None (top-level)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NONE">None (top-level)</SelectItem>
                        {departments.map((d) => (
                          <SelectItem key={d.id} value={d.id}>
                            {d.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button type="submit" disabled={createDept.isPending}>
                    <PlusIcon className="mr-2 h-4 w-4" />
                    Create
                  </Button>
                </form>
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
                    <TableHead className="w-[80px] text-right">Actions</TableHead>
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
                              onClick={() => deleteDept.mutate(dept.id)}
                              disabled={deleteDept.isPending}
                              aria-label={`Archive ${dept.name}`}
                            >
                              <Trash2Icon className="text-destructive h-4 w-4" />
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
                <CardDescription>Define shift schedules in 24-hour HH:MM format.</CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={handleCreateShift}
                  className="grid gap-4 sm:grid-cols-5 sm:items-end"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="shift-name">Name</Label>
                    <Input
                      id="shift-name"
                      value={shiftName}
                      onChange={(e) => setShiftName(e.target.value)}
                      placeholder="Day Shift"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="shift-start">Start (HH:MM)</Label>
                    <Input
                      id="shift-start"
                      value={shiftStart}
                      onChange={(e) => setShiftStart(e.target.value)}
                      placeholder="09:00"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="shift-end">End (HH:MM)</Label>
                    <Input
                      id="shift-end"
                      value={shiftEnd}
                      onChange={(e) => setShiftEnd(e.target.value)}
                      placeholder="18:00"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="shift-tz">Timezone</Label>
                    <Input
                      id="shift-tz"
                      value={shiftTimezone}
                      onChange={(e) => setShiftTimezone(e.target.value)}
                      placeholder="Asia/Kolkata"
                      required
                    />
                  </div>
                  <Button type="submit" disabled={createShift.isPending}>
                    <PlusIcon className="mr-2 h-4 w-4" />
                    Create
                  </Button>
                </form>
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
                    <TableHead className="w-[80px] text-right">Actions</TableHead>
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
                              onClick={() => deleteShift.mutate(shift.id)}
                              disabled={deleteShift.isPending}
                              aria-label={`Delete ${shift.name}`}
                            >
                              <Trash2Icon className="text-destructive h-4 w-4" />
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
      </Tabs>
    </div>
  );
}
