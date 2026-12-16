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
    <Card className="border-border/80 rounded-2xl shadow-xs">
      <CardHeader className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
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
        <div className="border-border/60 flex flex-wrap items-center gap-1.5 border-t pt-3">
          <Button
            type="button"
            variant={statusFilter === "ALL" ? "secondary" : "ghost"}
            aria-pressed={statusFilter === "ALL"}
            size="sm"
            className="h-7.5 gap-1.5 rounded-lg px-2.5 text-xs font-medium"
            onClick={() => setStatusFilter("ALL")}
          >
            <Users className="size-3.5" /> All Members
            <Badge variant="outline" className="ml-0.5 rounded-md px-1 py-0 text-xs">
              {counts.all}
            </Badge>
          </Button>

          <Button
            type="button"
            variant={statusFilter === "ACTIVE" ? "secondary" : "ghost"}
            aria-pressed={statusFilter === "ACTIVE"}
            size="sm"
            className="h-7.5 gap-1.5 rounded-lg px-2.5 text-xs font-medium"
            onClick={() => setStatusFilter("ACTIVE")}
          >
            <UserCheck className="text-success size-3.5" /> Active
            <Badge
              variant="outline"
              className="border-success/30 text-success ml-0.5 rounded-md px-1 py-0 text-xs"
            >
              {counts.active}
            </Badge>
          </Button>

          <Button
            type="button"
            variant={statusFilter === "INVITED" ? "secondary" : "ghost"}
            aria-pressed={statusFilter === "INVITED"}
            size="sm"
            className="h-7.5 gap-1.5 rounded-lg px-2.5 text-xs font-medium"
            onClick={() => setStatusFilter("INVITED")}
          >
            <Clock className="text-warning size-3.5" /> Pending Invites
            <Badge
              variant="outline"
              className="border-warning/30 text-warning ml-0.5 rounded-md px-1 py-0 text-xs"
            >
              {counts.invited}
            </Badge>
          </Button>

          {counts.suspended > 0 ? (
            <Button
              type="button"
              variant={statusFilter === "SUSPENDED" ? "secondary" : "ghost"}
              aria-pressed={statusFilter === "SUSPENDED"}
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs font-medium"
              onClick={() => setStatusFilter("SUSPENDED")}
            >
              Suspended
              <Badge variant="outline" className="ml-0.5 px-1 py-0 text-xs">
                {counts.suspended}
              </Badge>
            </Button>
          ) : null}

          {counts.removed > 0 ? (
            <Button
              type="button"
              variant={statusFilter === "REMOVED" ? "secondary" : "ghost"}
              aria-pressed={statusFilter === "REMOVED"}
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs font-medium"
              onClick={() => setStatusFilter("REMOVED")}
            >
              Removed
              <Badge variant="outline" className="ml-0.5 px-1 py-0 text-xs">
                {counts.removed}
              </Badge>
            </Button>
          ) : null}

          {onExportMembers && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ml-auto h-7 gap-1.5 px-2.5 text-xs font-medium"
              onClick={onExportMembers}
            >
              <Download className="text-primary size-3.5" /> Export CSV
            </Button>
          )}
        </div>
      </CardHeader>

      {usedSeats !== undefined && (
        <div className="space-y-2 px-6 pb-4">
          <p className="text-muted-foreground text-sm tabular-nums">
            {usedSeats} active seats
            {seatLimit === null
              ? " · Unlimited capacity"
              : seatLimit !== undefined
                ? ` of ${seatLimit}`
                : ""}
          </p>
          {typeof seatLimit === "number" && seatLimit > 0 && (
            <Progress
              aria-label="Team seat capacity"
              value={Math.min(100, (usedSeats / seatLimit) * 100)}
            />
          )}
        </div>
      )}
      <CardContent className="p-0">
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
                      className="group focus-visible:outline-ring flex min-w-0 items-center gap-3 rounded-lg text-left focus-visible:outline-2"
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
                      <span className="grid min-w-0 leading-tight">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-foreground group-hover:text-primary text-sm font-semibold wrap-anywhere transition-colors">
                            {member?.name}
                          </span>
                          {member?.memberCode ? (
                            <Badge variant="outline" className="font-mono text-xs">
                              {member.memberCode}
                            </Badge>
                          ) : null}
                        </span>
                        <span className="text-muted-foreground flex min-w-0 flex-wrap items-center gap-2 text-xs">
                          <span className="flex min-w-0 items-center gap-1">
                            <MailIcon aria-hidden="true" className="size-3 shrink-0" />
                            <span className="wrap-anywhere">{member?.email}</span>
                          </span>
                          {member?.department || member?.jobTitle ? (
                            <>
                              <span>•</span>
                              <span>
                                {[member?.jobTitle, member?.department].filter(Boolean).join(" • ")}
                              </span>
                            </>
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
