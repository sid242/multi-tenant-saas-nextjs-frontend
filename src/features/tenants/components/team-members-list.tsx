"use client";

import { useMemo, useState } from "react";
import {
  Clock,
  Download,
  Eye,
  MailIcon,
  MapPin,
  MoreVerticalIcon,
  RefreshCw,
  SearchIcon,
  ShieldAlert,
  Trash2Icon,
  UserCheck,
  UserMinus,
  Users,
} from "lucide-react";

import { EmptyState } from "@/components/molecules/empty-state";
import { ResponsiveFilterChips } from "@/components/molecules/responsive-filter-chips";
import { StatusBadge } from "@/components/molecules/status-badge";
import { DataTable } from "@/components/organisms/data-table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Typography } from "@/components/ui/typography";
import { initials } from "@/lib/format";
import { resolveStorageUrl } from "@/lib/storage";

import { MEMBER_ROLE_OPTIONS } from "../constants";
import type { TenantMember } from "../schemas";
import { MemberQuickRole } from "./member-quick-role";

type MemberStatusFilter = "ALL" | "ACTIVE" | "INVITED" | "SUSPENDED" | "REMOVED";

const memberStatus = {
  ACTIVE: { label: "Active", tone: "success" },
  INVITED: { label: "Invited", tone: "warning" },
  SUSPENDED: { label: "Suspended", tone: "destructive" },
  REMOVED: { label: "Removed", tone: "neutral" },
} as const;

interface TeamMembersListProps {
  members: TenantMember[];
  isLoading?: boolean;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onRoleChange: (memberId: string, newRole: string) => void | Promise<void>;
  seatLimit?: number | null;
  usedSeats?: number;
  onRemoveMember: (memberId: string, memberName: string) => void;
  onOffboardMember?: (member: TenantMember) => void;
  onTransferOwnership?: (memberId: string, memberName: string) => void;
  onResendInvite?: (email: string, role: string) => void;
  onManageAddresses?: (memberId: string, memberName: string) => void;
  onSelectMember?: (member: TenantMember) => void;
  onExportMembers?: () => void;
  isCurrentUserOwner?: boolean;
  canManageRoles?: boolean;
  canRemoveMembers?: boolean;
  roles?: Array<{ id?: string; name: string; description?: string | null }>;
}

/** Renders the team members list component. */
export function TeamMembersList({
  members = [],
  isLoading = false,
  searchQuery,
  onSearchChange,
  onRoleChange,
  onRemoveMember,
  onOffboardMember,
  onTransferOwnership,
  onResendInvite,
  isCurrentUserOwner = false,
  canManageRoles = true,
  canRemoveMembers = true,
  onManageAddresses,
  onSelectMember,
  onExportMembers,
  roles,
  seatLimit,
  usedSeats,
}: TeamMembersListProps) {
  const [statusFilter, setStatusFilter] = useState<MemberStatusFilter>("ALL");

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

  const counts = useMemo(() => {
    return {
      all: members?.length ?? 0,
      active: (members ?? []).filter((m) => m?.status === "ACTIVE").length,
      invited: (members ?? []).filter((m) => m?.status === "INVITED").length,
      suspended: (members ?? []).filter((m) => m?.status === "SUSPENDED").length,
      removed: (members ?? []).filter((m) => m?.status === "REMOVED").length,
    };
  }, [members]);

  const filteredMembers = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return (members ?? []).filter((m: TenantMember) => {
      const matchesSearch =
        !normalizedQuery ||
        (m?.name ?? "").toLowerCase().includes(normalizedQuery) ||
        (m?.email ?? "").toLowerCase().includes(normalizedQuery);
      if (!matchesSearch) return false;
      if (statusFilter !== "ALL" && m?.status !== statusFilter) return false;
      return true;
    });
  }, [members, searchQuery, statusFilter]);

  return (
    <Card className="border-border/80 min-w-0 rounded-2xl shadow-xs">
      <CardHeader className="flex flex-col gap-4 px-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <CardTitle className="text-base font-semibold">Organization Members</CardTitle>
            <CardDescription className="text-xs">
              Users who have access to workspace data and shared resources.
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-64">
            <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              aria-label="Search members by name or email"
              placeholder="Search by name or email…"
              value={searchQuery}
              onChange={(e) => onSearchChange(e?.target?.value ?? "")}
              className="border-border/80 h-9 rounded-xl pl-9 text-xs"
            />
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="border-border/60 flex flex-col gap-2.5 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
          <ResponsiveFilterChips
            label="Member status filters"
            inactiveVariant="ghost"
            buttonClassName="h-8 rounded-lg px-2.5 text-xs font-medium"
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as MemberStatusFilter)}
            options={[
              {
                value: "ALL",
                label: "All Members",
                count: counts.all,
                icon: <Users className="size-3.5" />,
              },
              {
                value: "ACTIVE",
                label: "Active",
                count: counts.active,
                icon: <UserCheck className="text-success size-3.5" />,
                badgeClassName: "border-success/30 text-success",
              },
              {
                value: "INVITED",
                label: "Pending Invites",
                count: counts.invited,
                icon: <Clock className="text-warning size-3.5" />,
                badgeClassName: "border-warning/30 text-warning",
              },
              ...(counts.suspended > 0
                ? [
                    {
                      value: "SUSPENDED",
                      label: "Suspended",
                      count: counts.suspended,
                    },
                  ]
                : []),
              ...(counts.removed > 0
                ? [
                    {
                      value: "REMOVED",
                      label: "Removed",
                      count: counts.removed,
                    },
                  ]
                : []),
            ]}
          />

          {onExportMembers && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 w-full shrink-0 gap-1.5 px-2.5 text-xs font-medium sm:w-auto"
              onClick={onExportMembers}
            >
              <Download className="text-primary size-3.5" /> Export CSV
            </Button>
          )}
        </div>
      </CardHeader>

      {usedSeats !== undefined && (
        <div className="space-y-2 px-4 pb-4 sm:px-6">
          <Typography variant="muted" className="tabular-nums">
            {usedSeats} active seats
            {seatLimit === null
              ? " · Unlimited capacity"
              : seatLimit !== undefined
                ? ` of ${seatLimit}`
                : ""}
          </Typography>
          {typeof seatLimit === "number" && seatLimit > 0 && (
            <Progress
              aria-label="Team seat capacity"
              value={Math.min(100, (usedSeats / seatLimit) * 100)}
            />
          )}
        </div>
      )}
      <CardContent className="min-w-0 p-0 [&>div]:rounded-none [&>div]:rounded-b-2xl [&>div]:border-0 [&>div]:border-t [&>div]:shadow-none">
        {
          <DataTable<TenantMember>
            label="Team members"
            rows={filteredMembers}
            getRowId={(member) => member.id}
            loading={isLoading}
            emptyState={
              <EmptyState
                title="No matching members"
                description="Change your filters or invite a teammate."
              />
            }
            columns={[
              {
                id: "member",
                heading: "Member",
                cell: (member) => (
                  <>
                    <button
                      type="button"
                      className="group focus-visible:outline-ring flex w-full min-w-0 items-start gap-3 rounded-lg text-left focus-visible:outline-2 sm:items-center"
                      disabled={!onSelectMember}
                      onClick={() => onSelectMember?.(member)}
                    >
                      <Avatar className="ring-primary/40 size-9 shrink-0 transition-all group-hover:ring-2">
                        {member?.avatarUrl ? (
                          <AvatarImage
                            src={resolveStorageUrl(member.avatarUrl)}
                            alt={member?.name}
                          />
                        ) : null}
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                          {initials(member?.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="grid min-w-0 flex-1 gap-0.5 leading-tight">
                        <span className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <span className="text-foreground group-hover:text-primary text-sm font-semibold break-words transition-colors">
                            {member?.name}
                          </span>
                          {member?.memberCode ? (
                            <Badge variant="outline" className="shrink-0 font-mono text-xs">
                              {member.memberCode}
                            </Badge>
                          ) : null}
                        </span>
                        <span className="text-muted-foreground flex min-w-0 flex-col gap-0.5 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
                          <span className="flex min-w-0 items-center gap-1">
                            <MailIcon aria-hidden="true" className="size-3 shrink-0" />
                            <span className="min-w-0 truncate">{member?.email}</span>
                          </span>
                          {member?.department || member?.jobTitle ? (
                            <span className="flex min-w-0 items-center gap-1.5">
                              <span className="hidden sm:inline">•</span>
                              <span className="truncate">
                                {[member?.jobTitle, member?.department].filter(Boolean).join(" • ")}
                              </span>
                            </span>
                          ) : null}
                        </span>
                      </span>
                    </button>
                  </>
                ),
              },
              {
                id: "status",
                heading: "Status",
                cell: (member) => (
                  <>
                    <StatusBadge
                      {...(memberStatus[member.status] ?? {
                        label: member.status,
                        tone: "neutral",
                      })}
                    />
                  </>
                ),
              },
              {
                id: "role",
                heading: "Role",
                cell: (member) => (
                  <>
                    {(() => {
                      const currentRole = member?.role ?? "MEMBER";
                      const isKnownRole = availableRoleOptions.some(
                        (opt) => opt.value.toUpperCase() === currentRole.toUpperCase(),
                      );
                      const options = isKnownRole
                        ? availableRoleOptions
                        : [...availableRoleOptions, { value: currentRole, label: currentRole }];

                      return (
                        <MemberQuickRole
                          memberId={member.id}
                          name={member.name}
                          role={currentRole}
                          options={[...options]}
                          onSave={onRoleChange}
                          disabled={
                            !(canManageRoles && member?.canAssignRole === true) ||
                            (member?.role === "OWNER" && !isCurrentUserOwner)
                          }
                        />
                      );
                    })()}
                  </>
                ),
              },
              {
                id: "actions",
                heading: "Actions",
                cell: (member) => (
                  <>
                    {(() => {
                      const canDeleteRow = canRemoveMembers && member?.canDelete === true;
                      const hasDropdownAction =
                        Boolean(onSelectMember) ||
                        Boolean(onManageAddresses) ||
                        canDeleteRow ||
                        (isCurrentUserOwner && member?.role !== "OWNER") ||
                        (member?.status === "INVITED" && Boolean(onResendInvite));
                      if (!hasDropdownAction) return null;
                      return (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              aria-label={`Actions for ${member.name}`}
                            >
                              <MoreVerticalIcon className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel className="text-xs">
                              Member Actions
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {onSelectMember && (
                              <DropdownMenuItem
                                className="gap-2 text-xs"
                                onClick={() => onSelectMember(member)}
                              >
                                <Eye className="size-3.5" /> View Profile & Details
                              </DropdownMenuItem>
                            )}
                            {onManageAddresses ? (
                              <DropdownMenuItem
                                className="gap-2 text-xs"
                                onClick={() => onManageAddresses(member.id, member.name)}
                              >
                                <MapPin className="size-3.5" /> Addresses
                              </DropdownMenuItem>
                            ) : null}
                            {member?.status === "INVITED" && onResendInvite ? (
                              <DropdownMenuItem
                                className="gap-2 text-xs"
                                onClick={() => onResendInvite(member.email, member.role)}
                              >
                                <RefreshCw className="size-3.5" /> Resend Invite
                              </DropdownMenuItem>
                            ) : null}
                            {isCurrentUserOwner &&
                              member?.role !== "OWNER" &&
                              member?.status === "ACTIVE" &&
                              onTransferOwnership && (
                                <DropdownMenuItem
                                  className="text-warning focus:text-warning dark:text-warning gap-2 text-xs"
                                  onClick={() => onTransferOwnership(member.id, member.name)}
                                >
                                  <ShieldAlert className="size-3.5" /> Transfer Ownership
                                </DropdownMenuItem>
                              )}
                            {canDeleteRow &&
                              member?.status === "ACTIVE" &&
                              member?.role !== "OWNER" &&
                              onOffboardMember && (
                                <DropdownMenuItem
                                  className="text-warning focus:text-warning dark:text-warning gap-2 text-xs"
                                  onClick={() => onOffboardMember(member)}
                                >
                                  <UserMinus className="size-3.5" /> Offboard Member
                                </DropdownMenuItem>
                              )}
                            {canDeleteRow && (
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive gap-2 text-xs"
                                onClick={() => onRemoveMember(member.id, member.name)}
                              >
                                <Trash2Icon className="size-3.5" />{" "}
                                {member?.status === "INVITED"
                                  ? "Revoke Invitation"
                                  : "Remove from Organization"}
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      );
                    })()}
                  </>
                ),
              },
            ]}
          />
        }
      </CardContent>
    </Card>
  );
}
