"use client";

import * as React from "react";
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  LayersIcon,
  SearchIcon,
  ShieldCheckIcon,
  ShieldXIcon,
  UsersIcon,
} from "lucide-react";

import { DataTable } from "@/components/organisms/data-table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import { useEffectiveAccess } from "../queries";

interface EffectiveAccessViewProps {
  tenantId: string;
  userId: string;
}

/** Renders the effective access view component. */
export function EffectiveAccessView({ tenantId, userId }: EffectiveAccessViewProps) {
  const [searchTerm, setSearchTerm] = React.useState("");
  const { data, isLoading } = useEffectiveAccess(tenantId, userId);

  const filteredPermissions = React.useMemo(() => {
    if (!data?.permissionsProvenance) return [];
    if (!searchTerm.trim()) return data.permissionsProvenance;
    const term = searchTerm.toLowerCase();
    return data.permissionsProvenance.filter(
      (p) =>
        p.key.toLowerCase().includes(term) ||
        p.name.toLowerCase().includes(term) ||
        (p.moduleName && p.moduleName.toLowerCase().includes(term)),
    );
  }, [data, searchTerm]);

  if (isLoading) {
    return (
      <Card className="shadow-xs">
        <CardContent className="text-muted-foreground flex h-40 items-center justify-center text-sm">
          Resolving effective permissions and group inheritance...
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card className="shadow-xs">
        <CardContent className="text-muted-foreground flex h-40 items-center justify-center text-sm">
          No effective access profile found for this member.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Status Banner */}
      <Card className="shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShieldCheckIcon className="text-primary h-5 w-5" />
                Effective Access Profile: {data.user.name || data.user.email}
              </CardTitle>
              <CardDescription>
                Consolidated permissions calculated across direct member roles and active user group
                memberships.
              </CardDescription>
            </div>

            {data.isEffectiveActive ? (
              <Badge
                variant="outline"
                className="border-success/40 bg-success/10 text-success dark:bg-success/10 dark:text-success w-fit"
              >
                <CheckCircle2Icon className="text-success mr-1 h-3.5 w-3.5" />
                Active Access
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="border-warning/40 bg-warning/10 text-warning dark:bg-warning/10 dark:text-warning w-fit"
              >
                <AlertTriangleIcon className="text-warning mr-1 h-3.5 w-3.5" />
                Access Suspended
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {data.overallDenialReason && (
            <div className="border-warning/30 bg-warning/10 text-warning dark:text-warning flex items-center gap-2 rounded-md border p-3 text-xs">
              <AlertTriangleIcon className="h-4 w-4 shrink-0" />
              <span>{data.overallDenialReason}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Direct Roles */}
            <div className="bg-muted/20 space-y-2 rounded-lg border p-3">
              <div className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold">
                <ShieldCheckIcon className="text-primary h-4 w-4" />
                Direct Roles ({data.directRoles?.length ?? 0})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(data.directRoles?.length ?? 0) === 0 ? (
                  <span className="text-muted-foreground text-xs italic">
                    No direct roles assigned
                  </span>
                ) : (
                  data.directRoles?.map((r) => (
                    <Badge key={r.id} variant="secondary">
                      {r.name}
                    </Badge>
                  ))
                )}
              </div>
            </div>

            {/* User Groups */}
            <div className="bg-muted/20 space-y-2 rounded-lg border p-3">
              <div className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold">
                <UsersIcon className="text-info h-4 w-4" />
                User Groups ({data.groups?.length ?? 0})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(data.groups?.length ?? 0) === 0 ? (
                  <span className="text-muted-foreground text-xs italic">No group memberships</span>
                ) : (
                  data.groups?.map((g) => (
                    <Badge
                      key={g.id}
                      variant="outline"
                      className="border-info/30 text-info dark:text-info"
                    >
                      {g.name} ({g.roles?.length ?? 0} roles)
                    </Badge>
                  ))
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Permissions Matrix with Provenance */}
      <Card className="shadow-xs">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <LayersIcon className="text-primary h-4 w-4" />
              Effective Permissions Matrix ({data.effectivePermissions?.length ?? 0} active)
            </CardTitle>
            <CardDescription>
              Every permission granted to this user with verified direct or group inheritance
              provenance.
            </CardDescription>
          </div>

          <div className="relative w-full sm:w-64">
            <SearchIcon className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
            <Input
              placeholder="Filter permissions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-9 pl-9 text-xs"
            />
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border">
            <DataTable
              label="effective access view"
              rows={filteredPermissions}
              getRowId={(perm) => perm.key}
              loading={false}
              emptyState={null}
              columns={[
                {
                  id: "column-0",
                  heading: <>Permission</>,
                  cell: (perm) => {
                    return (
                      <>
                        <div className="text-xs font-semibold">{perm.name}</div>
                        <div className="text-muted-foreground font-mono text-xs">{perm.key}</div>
                      </>
                    );
                  },
                },
                {
                  id: "column-1",
                  heading: <>Module / Scope</>,
                  className: "text-muted-foreground text-xs",
                  cell: (perm) => {
                    return <>{perm.moduleName || perm.moduleKey || "Core"}</>;
                  },
                },
                {
                  id: "column-2",
                  heading: <>Status</>,
                  cell: (perm) => {
                    return (
                      <>
                        {perm.isAllowed ? (
                          <Badge
                            variant="outline"
                            className="border-success/30 bg-success/10 text-success dark:bg-success/10 dark:text-success"
                          >
                            <ShieldCheckIcon className="mr-1 h-3 w-3" />
                            Allowed
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-destructive/30 bg-destructive/10 text-destructive dark:bg-destructive/10 dark:text-destructive"
                          >
                            <ShieldXIcon className="mr-1 h-3 w-3" />
                            Denied
                          </Badge>
                        )}
                      </>
                    );
                  },
                },
                {
                  id: "column-3",
                  heading: <>Source & Provenance</>,
                  cell: (perm) => {
                    return (
                      <>
                        <div className="flex flex-wrap gap-1">
                          {perm.sources?.map((s, idx) => (
                            <Badge
                              key={`${s.roleId}-${idx}`}
                              variant={s.source === "DIRECT" ? "secondary" : "outline"}
                              className={
                                s.source === "GROUP"
                                  ? "border-info/40 text-info dark:text-info text-xs"
                                  : "text-xs"
                              }
                            >
                              {s.source === "GROUP"
                                ? `Group "${s.groupName}" → ${s.roleName}`
                                : `Direct: ${s.roleName}`}
                            </Badge>
                          ))}
                        </div>
                        {perm.denialReason && (
                          <div className="text-warning mt-1 text-xs italic">
                            Reason: {perm.denialReason}
                          </div>
                        )}
                      </>
                    );
                  },
                },
              ]}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
