"use client";

import { useState } from "react";
import { Copy, Lock, PencilIcon, Shield, ShieldCheck, Trash2Icon, Users } from "lucide-react";

import { ResponsiveOverflow } from "@/components/molecules/responsive-overflow";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import type { Role } from "../schemas";

/** Renders the action badge component. */
export function ActionBadge({ action, permKey }: { action?: string; permKey?: string }) {
  const act = (action ?? permKey?.split(":")[1] ?? "manage").toLowerCase();
  if (act === "read" || act === "view") {
    return (
      <span className="border-success/20 bg-success/10 text-success dark:text-success inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase">
        Read
      </span>
    );
  }
  if (act === "create" || act === "write" || act === "upload") {
    return (
      <span className="border-info/20 bg-info/10 text-info dark:text-info inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase">
        Create
      </span>
    );
  }
  if (act === "update" || act === "edit") {
    return (
      <span className="border-warning/20 bg-warning/10 text-warning dark:text-warning inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase">
        Update
      </span>
    );
  }
  if (act === "delete" || act === "remove") {
    return (
      <span className="border-destructive/20 bg-destructive/10 text-destructive dark:text-destructive inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase">
        Delete
      </span>
    );
  }
  if (act === "invite") {
    return (
      <span className="border-info/20 bg-info/10 text-info dark:text-info inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase">
        Invite
      </span>
    );
  }
  if (act === "assign") {
    return (
      <span className="border-primary/20 bg-primary/10 text-primary dark:text-primary inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase">
        Assign
      </span>
    );
  }
  return (
    <span className="border-primary/20 bg-primary/10 text-primary dark:text-primary inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase">
      {action ?? "Manage"}
    </span>
  );
}

interface RoleCardProps {
  role: Role;
  onEdit?: (role: Role) => void;
  onDelete?: (roleId: string, roleName: string) => void;
  onClone?: (role: Role) => void;
}

/** Renders the role card component. */
export function RoleCard({ role, onEdit, onDelete, onClone }: RoleCardProps) {
  const [expandedPermissions, setExpandedPermissions] = useState(false);
  const isWildcard = role?.permissions?.includes("*");
  const permissionsList = role?.permissions ?? [];
  const permissionChips = permissionsList.map((perm: string) => {
    const parts = perm.split(":");
    const resource = parts[0] ?? perm;
    const action = parts[1] ?? "";
    return (
      <div
        key={perm}
        className="border-border/60 bg-muted/30 text-foreground inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs"
      >
        <Typography variant="code" as="span" className="bg-transparent p-0 text-xs font-normal">
          {resource}
        </Typography>
        {action && <ActionBadge action={action} />}
      </div>
    );
  });

  return (
    <Card className="border-border/70 bg-card/60 hover:border-border rounded-2xl shadow-xs transition-all hover:shadow-sm">
      <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border",
              role?.isSystem
                ? "bg-muted text-muted-foreground border-border/80"
                : "bg-primary/10 text-primary border-primary/20",
            )}
          >
            {role?.isSystem ? <Lock className="size-4" /> : <ShieldCheck className="size-4" />}
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-foreground text-base font-bold tracking-tight">
                {role?.name}
              </CardTitle>

              {role?.code && (
                <Badge variant="outline" className="font-mono text-xs uppercase">
                  {role.code}
                </Badge>
              )}

              {role?.isActive === false && (
                <Badge variant="destructive" className="h-5 px-1.5 font-mono text-xs">
                  ARCHIVED
                </Badge>
              )}

              {role?.isSystem ? (
                <Badge
                  variant="outline"
                  className="border-muted h-5 gap-1 px-1.5 font-mono text-xs"
                >
                  <Lock className="size-2.5" /> SYSTEM
                </Badge>
              ) : (
                <Badge variant="secondary" className="h-5 px-1.5 font-mono text-xs">
                  CUSTOM
                </Badge>
              )}

              <Badge
                variant="outline"
                className="text-muted-foreground h-5 gap-1 font-mono text-xs"
              >
                <Users className="size-2.5" /> {role?.assignedUsersCount ?? role?.usersCount ?? 0}{" "}
                {(role?.assignedUsersCount ?? role?.usersCount ?? 0) === 1 ? "member" : "members"}
              </Badge>

              {role?.assignedGroupsCount !== undefined && role.assignedGroupsCount > 0 ? (
                <Badge
                  variant="outline"
                  className="text-muted-foreground h-5 gap-1 font-mono text-xs"
                >
                  {role.assignedGroupsCount} {role.assignedGroupsCount === 1 ? "group" : "groups"}
                </Badge>
              ) : null}
            </div>

            {role?.description && (
              <CardDescription className="text-xs leading-relaxed">
                {role?.description}
              </CardDescription>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-1 self-end sm:self-start">
          {!role?.isSystem && onEdit && (
            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:text-foreground size-9 rounded-lg sm:size-8"
              onClick={() => onEdit(role)}
              aria-label={`Edit ${role?.name}`}
              title="Edit custom role"
            >
              <PencilIcon className="size-4" />
            </Button>
          )}

          {onClone && (
            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:text-foreground size-9 rounded-lg sm:size-8"
              onClick={() => onClone(role)}
              aria-label={`Clone ${role?.name}`}
              title="Clone this role"
            >
              <Copy className="size-4" />
            </Button>
          )}

          {!role?.isSystem && onDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 size-9 rounded-lg sm:size-8"
              onClick={() => onDelete(role?.id, role?.name)}
              aria-label={`Delete ${role?.name}`}
              title="Delete role"
            >
              <Trash2Icon className="size-4" />
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="border-border/40 border-t pt-2">
        <div className="space-y-2">
          <div className="text-muted-foreground flex items-center justify-between text-xs font-medium">
            <span>
              Granted Permissions ({isWildcard ? "Full Wildcard Authority" : permissionsList.length}
              )
            </span>
            {isWildcard && (
              <span className="text-primary dark:text-primary font-mono text-xs font-semibold">
                Full System Superuser (*)
              </span>
            )}
          </div>

          {isWildcard ? (
            <span className="border-primary/30 bg-primary/10 text-primary dark:text-primary inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold">
              <Shield className="size-3.5" /> Wildcard Superuser Authority (*)
            </span>
          ) : permissionsList.length === 0 ? (
            <Typography variant="help" as="span" className="italic">
              No active permissions assigned to this role.
            </Typography>
          ) : expandedPermissions ? (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">{permissionChips}</div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                onClick={() => setExpandedPermissions(false)}
              >
                Show fewer
              </Button>
            </div>
          ) : (
            <ResponsiveOverflow
              mode="wrap-lines"
              maxLines={3}
              gap={6}
              renderMore={(hiddenCount) => (
                <button
                  type="button"
                  onClick={() => setExpandedPermissions(true)}
                  className="border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 inline-flex cursor-pointer items-center rounded-md border px-2 py-0.5 text-xs font-medium transition-colors"
                >
                  +{hiddenCount} more
                </button>
              )}
            >
              {permissionChips}
            </ResponsiveOverflow>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
