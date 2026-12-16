"use client";

import { useMemo } from "react";
import { Briefcase, Calendar, Mail, MapPin, Shield, UserMinus } from "lucide-react";

import { TemporalGrantBadge } from "@/components/molecules/temporal-grant-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Typography } from "@/components/ui/typography";
import { MemberAccessExplainer } from "@/features/access/rbac";
import { formatDate } from "@/lib/date";
import { initials } from "@/lib/format";
import { resolveStorageUrl } from "@/lib/storage";

import { MEMBER_ROLE_OPTIONS } from "../constants";
import { useActiveTenant } from "../queries";
import type { TenantMember } from "../schemas";
import { MemberRoleForm } from "./member-role-form";

interface MemberDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: TenantMember | null;
  tenantId?: string;
  onRoleChange?: (
    memberId: string,
    newRole: string,
    options?: { validFrom?: string | null; validTo?: string | null },
  ) => void | Promise<void>;
  onOffboardMember?: (member: TenantMember) => void;
  onManageAddresses?: (memberId: string, memberName: string) => void;
  canManageRoles?: boolean;
  canRemoveMembers?: boolean;
  roles?: Array<{ id?: string; name: string; description?: string | null }>;
}

/** Renders the member drawer component. */
export function MemberDrawer({
  open,
  onOpenChange,
  member,
  tenantId,
  onRoleChange,
  onOffboardMember,
  onManageAddresses,
  canManageRoles = true,
  canRemoveMembers = true,
  roles,
}: MemberDrawerProps) {
  const { activeTenantId } = useActiveTenant();
  const effectiveTenantId = tenantId ?? member?.tenantId ?? activeTenantId ?? "";
  const availableRoleOptions = useMemo(() => {
    if (roles && roles.length > 0) {
      return roles.map((r) => {
        const matchingSystem = MEMBER_ROLE_OPTIONS.find(
          (opt) => opt.value.toUpperCase() === r.name.toUpperCase(),
        );
        return {
          value: r.name,
          label: matchingSystem?.label ?? r.name,
        };
      });
    }
    return MEMBER_ROLE_OPTIONS;
  }, [roles]);

  if (!member) return null;

  const currentRole = member.role ?? "MEMBER";
  const existingValidTo = member.roles?.find((r) => Boolean(r?.validTo))?.validTo ?? null;
  const hasSecurityActions =
    Boolean(onManageAddresses) ||
    Boolean(
      canRemoveMembers && member.status === "ACTIVE" && member.role !== "OWNER" && onOffboardMember,
    );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full max-w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl"
      >
        <SheetHeader className="border-border/60 shrink-0 gap-3 border-b px-4 pt-5 pr-11 pb-4 text-left sm:px-6">
          <div className="flex items-start gap-3">
            <Avatar className="size-12 shrink-0">
              {member?.avatarUrl ? (
                <AvatarImage src={resolveStorageUrl(member.avatarUrl)} alt={member?.name} />
              ) : null}
              <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                {initials(member.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <SheetTitle className="text-foreground truncate text-base font-bold">
                  {member.name}
                </SheetTitle>
                {member.memberCode && (
                  <Badge variant="outline" className="shrink-0 font-mono text-xs">
                    {member.memberCode}
                  </Badge>
                )}
              </div>
              <SheetDescription className="text-muted-foreground truncate text-xs">
                {member.email}
              </SheetDescription>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <Badge
              variant={
                member.status === "ACTIVE"
                  ? "outline"
                  : member.status === "INVITED"
                    ? "secondary"
                    : "destructive"
              }
              className="text-xs font-semibold tracking-wider uppercase"
            >
              {member.status}
            </Badge>
            <Badge variant="secondary" className="text-xs font-medium">
              Role: {member.role}
            </Badge>
            {member.employmentType && (
              <Badge variant="outline" className="text-xs capitalize">
                {member.employmentType.toLowerCase().replace(/_/g, " ")}
              </Badge>
            )}
            {member.offboardedAt && (
              <Badge variant="destructive" className="text-xs">
                Offboarded
              </Badge>
            )}
          </div>
        </SheetHeader>

        <Tabs defaultValue="profile" className="flex min-h-0 flex-1 flex-col gap-0">
          <div className="border-border/60 bg-muted/20 shrink-0 border-b px-4 py-2.5 sm:px-6">
            <TabsList className="w-full justify-start">
              {[
                { value: "profile", label: "Profile" },
                { value: "roles", label: "Roles & expiry" },
                { value: "actions", label: "Security & addresses" },
                { value: "scopes", label: "Data scopes" },
              ].map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
            {/* Tab 1: Profile & HR Fields */}
            <TabsContent value="profile" className="mt-0 space-y-4">
              <div className="border-border/70 bg-muted/20 space-y-3 rounded-xl border p-4">
                <Typography
                  variant="small"
                  weight="semibold"
                  as="h4"
                  className="flex items-center gap-1.5"
                >
                  <Briefcase className="text-primary size-3.5 shrink-0" />
                  <span>Employment &amp; Organization</span>
                </Typography>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="min-w-0 space-y-0.5">
                    <Typography variant="help" as="span" className="block">
                      Job Title
                    </Typography>
                    <Typography variant="small" as="span" className="block wrap-anywhere">
                      {member.jobTitle || "Not specified"}
                    </Typography>
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <Typography variant="help" as="span" className="block">
                      Department
                    </Typography>
                    <Typography variant="small" as="span" className="block wrap-anywhere">
                      {member.primaryDepartmentName || member.department || "Not specified"}
                    </Typography>
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <Typography variant="help" as="span" className="block">
                      Employment Type
                    </Typography>
                    <Typography variant="small" as="span" className="block capitalize">
                      {member.employmentType
                        ? member.employmentType.toLowerCase().replace(/_/g, " ")
                        : "Standard"}
                    </Typography>
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <Typography variant="help" as="span" className="block">
                      Work Location
                    </Typography>
                    <Typography variant="small" as="span" className="block wrap-anywhere">
                      {member.location || "Remote / Default"}
                    </Typography>
                  </div>
                </div>
              </div>

              <div className="border-border/70 bg-muted/20 space-y-2.5 rounded-xl border p-4">
                <Typography
                  variant="small"
                  weight="semibold"
                  as="h4"
                  className="flex items-center gap-1.5"
                >
                  <Mail className="text-primary size-3.5 shrink-0" />
                  <span>Contact Details</span>
                </Typography>
                <dl className="divide-border/50 divide-y text-xs">
                  <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <dt className="text-muted-foreground shrink-0">Primary Email</dt>
                    <dd className="min-w-0 font-medium break-all sm:text-right">{member.email}</dd>
                  </div>
                  {member.workEmail && (
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                      <dt className="text-muted-foreground shrink-0">Work Email</dt>
                      <dd className="min-w-0 font-medium break-all sm:text-right">
                        {member.workEmail}
                      </dd>
                    </div>
                  )}
                  <div className="flex flex-col gap-0.5 pt-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <dt className="text-muted-foreground shrink-0">Phone Number</dt>
                    <dd className="min-w-0 font-medium break-words sm:text-right">
                      {member.phone || "Not provided"}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="border-border/70 bg-muted/20 space-y-2.5 rounded-xl border p-4">
                <Typography
                  variant="small"
                  weight="semibold"
                  as="h4"
                  className="flex items-center gap-1.5"
                >
                  <Calendar className="text-primary size-3.5 shrink-0" />
                  <span>Timeline &amp; Activity</span>
                </Typography>
                <dl className="divide-border/50 divide-y text-xs">
                  <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <dt className="text-muted-foreground shrink-0">Joined Date</dt>
                    <dd className="font-medium sm:text-right">
                      {member.joinedAt
                        ? formatDate(new Date(member.joinedAt))
                        : "Pending acceptance"}
                    </dd>
                  </div>
                  {member.invitedAt && (
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                      <dt className="text-muted-foreground shrink-0">Invited On</dt>
                      <dd className="font-medium sm:text-right">
                        {formatDate(new Date(member.invitedAt))}
                      </dd>
                    </div>
                  )}
                  {member.lastLoginAt && (
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                      <dt className="text-muted-foreground shrink-0">Last Login</dt>
                      <dd className="font-medium sm:text-right">
                        {formatDate(new Date(member.lastLoginAt))}
                      </dd>
                    </div>
                  )}
                  {member.offboardedAt && (
                    <div className="text-destructive flex flex-col gap-0.5 pt-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                      <dt className="shrink-0">Offboarded On</dt>
                      <dd className="font-semibold sm:text-right">
                        {formatDate(new Date(member.offboardedAt))}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            </TabsContent>

            {/* Tab 2: Role & Access */}
            <TabsContent value="roles" className="mt-0 space-y-4">
              {member.roles && member.roles.length > 0 && (
                <div className="space-y-2">
                  <Typography variant="help" weight="semibold" className="tracking-wider uppercase">
                    Active Role Grants
                  </Typography>
                  <div className="space-y-2">
                    {member.roles.map((role) => (
                      <div
                        key={role.id}
                        className="border-border/70 bg-card flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm"
                      >
                        <Typography variant="small" weight="medium" as="span">
                          {role.name}
                        </Typography>
                        <TemporalGrantBadge validFrom={role.validFrom} validTo={role.validTo} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-border/70 bg-muted/20 space-y-3.5 rounded-xl border p-4">
                <div className="space-y-1">
                  <Typography
                    variant="small"
                    weight="semibold"
                    as="h4"
                    className="flex items-center gap-1.5"
                  >
                    <Shield className="text-primary size-3.5 shrink-0" />
                    <span>Assigned Workspace Role</span>
                  </Typography>
                  <Typography variant="help">
                    Determines feature access and tenant management permissions.
                  </Typography>
                </div>

                {canManageRoles &&
                member.canAssignRole === true &&
                onRoleChange &&
                member.role !== "OWNER" ? (
                  <MemberRoleForm
                    key={member.id}
                    role={currentRole}
                    validTo={existingValidTo}
                    options={[...availableRoleOptions]}
                    onSave={(role, validTo) => onRoleChange(member.id, role, { validTo })}
                  />
                ) : (
                  <div className="space-y-2 pt-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="px-2.5 py-1 text-xs font-semibold">
                        {member.role}
                      </Badge>
                      {existingValidTo && (
                        <Badge variant="secondary" className="px-2 py-0.5 text-xs">
                          Expires {formatDate(existingValidTo)}
                        </Badge>
                      )}
                    </div>
                    {member.role === "OWNER" && (
                      <Typography variant="help">
                        Primary owner of this organization. Ownership must be transferred before
                        role changes.
                      </Typography>
                    )}
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Tab 3: Security & Addresses */}
            <TabsContent value="actions" className="mt-0 space-y-4">
              {onManageAddresses && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 w-full justify-start gap-2 text-xs"
                  onClick={() => {
                    onOpenChange(false);
                    onManageAddresses(member.id, member.name);
                  }}
                >
                  <MapPin className="text-primary size-3.5 shrink-0" /> Manage Physical Addresses
                </Button>
              )}

              {canRemoveMembers &&
                member.status === "ACTIVE" &&
                member.role !== "OWNER" &&
                onOffboardMember && (
                  <div className="border-destructive/30 bg-destructive/5 space-y-2.5 rounded-xl border p-4">
                    <Typography
                      variant="small"
                      weight="semibold"
                      color="destructive"
                      as="h5"
                      className="flex items-center gap-1.5"
                    >
                      <UserMinus className="size-3.5 shrink-0" />
                      <span>Offboarding Lifecycle</span>
                    </Typography>
                    <Typography variant="help">
                      Safely revoke sessions, suspend access, and reassign owned resources to a
                      teammate.
                    </Typography>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="mt-1 h-8 w-full gap-2 text-xs"
                      onClick={() => {
                        onOpenChange(false);
                        onOffboardMember(member);
                      }}
                    >
                      <UserMinus className="size-3.5" /> Start Offboarding
                    </Button>
                  </div>
                )}

              {!hasSecurityActions && (
                <div className="border-border/70 bg-muted/20 rounded-xl border border-dashed p-4 text-center">
                  <Typography variant="help">
                    No additional security or address actions are available for this member with
                    your current permissions.
                  </Typography>
                </div>
              )}
            </TabsContent>

            {/* Tab 4: Data Scopes */}
            <TabsContent value="scopes" className="mt-0 space-y-4">
              <dl className="border-border/70 bg-muted/20 grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-3">
                <div className="min-w-0 space-y-0.5">
                  <Typography variant="help" as="dt">
                    Primary department
                  </Typography>
                  <Typography variant="small" as="dd" className="wrap-anywhere">
                    {member.primaryDepartmentName ??
                      member.department ??
                      (member.primaryDepartmentId ? "Assigned department" : "Unassigned")}
                  </Typography>
                </div>
                <div className="min-w-0 space-y-0.5">
                  <Typography variant="help" as="dt">
                    Shift
                  </Typography>
                  <Typography variant="small" as="dd" className="wrap-anywhere">
                    {member.shiftName ?? (member.shiftId ? "Assigned shift" : "Unassigned")}
                  </Typography>
                </div>
                <div className="min-w-0 space-y-0.5">
                  <Typography variant="help" as="dt">
                    Reporting manager
                  </Typography>
                  <Typography variant="small" as="dd" className="wrap-anywhere">
                    {member.managerMemberName ??
                      (member.managerMemberId ? "Assigned manager" : "Unassigned")}
                  </Typography>
                </div>
              </dl>
              {effectiveTenantId && member.id && (
                <MemberAccessExplainer tenantId={effectiveTenantId} memberId={member.id} />
              )}
            </TabsContent>
          </div>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
