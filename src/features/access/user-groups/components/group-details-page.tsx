"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Edit,
  Globe,
  Key,
  Loader2,
  Lock,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/molecules/confirm-dialog";
import { DataTable } from "@/components/organisms/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PLATFORM_ROUTES, TENANT_PATHS } from "@/config/routes";
import {
  hasPlatformPermission,
  PLATFORM_PERMISSION_KEYS,
  usePlatformMe,
  useStaffList,
} from "@/features/platform";
import {
  hasTenantPermission,
  TENANT_PERMISSIONS,
  useActiveTenant,
  useTenantContext,
  useTenantMembers,
} from "@/features/tenants";
import { useCan } from "@/lib/auth/capabilities";
import { formatDate, formatDateOnly } from "@/lib/format";
import { useTenantHref } from "@/lib/tenancy";

import {
  useAddPlatformGroupMembers,
  useAddTenantGroupMembers,
  useArchivePlatformGroup,
  useArchiveTenantGroup,
  useDeletePlatformGroupPermanent,
  useDeleteTenantGroupPermanent,
  usePlatformGroup,
  usePlatformGroupMembers,
  usePlatformGroupPermissions,
  usePlatformGroupPolicies,
  usePlatformGroupRoles,
  useRemovePlatformGroupMember,
  useRemoveTenantGroupMember,
  useTenantGroup,
  useTenantGroupMembers,
  useTenantGroupPermissions,
  useTenantGroupPolicies,
  useTenantGroupRoles,
  useUnbindPlatformGroupPolicy,
  useUnbindPlatformGroupRole,
  useUnbindTenantGroupPolicy,
  useUnbindTenantGroupRole,
} from "../queries";
import type { PlatformGroupMember, TenantGroupMember } from "../types";
import { formatPermissionsSummary } from "../utils";
import { AssignGroupPoliciesDialog } from "./assign-group-policies-dialog";
import { AssignGroupRolesDialog } from "./assign-group-roles-dialog";
import { GroupStatusBadge } from "./group-status-badge";

interface GroupDetailsPageProps {
  scope: "TENANT" | "PLATFORM";
  groupId: string;
  backHref?: string;
}

/** Renders the group details page component. */
export function GroupDetailsPage({ scope, groupId, backHref }: GroupDetailsPageProps) {
  const router = useRouter();
  const isTenant = scope === "TENANT";
  const { activeTenant, activeTenantId: rawTenantId } = useActiveTenant({ enabled: isTenant });
  const activeTenantId = rawTenantId ?? undefined;
  const tenantHref = useTenantHref();
  const policyUpdate = useCan("groups", "update", isTenant ? activeTenantId : null);
  const policyDelete = useCan("groups", "delete", isTenant ? activeTenantId : null);

  // Permissions
  const { data: tenantContext } = useTenantContext(isTenant ? activeTenantId : undefined);
  const { data: platformStaff } = usePlatformMe({ enabled: !isTenant });

  const hasEditPermission = isTenant
    ? hasTenantPermission(tenantContext?.permissions ?? [], TENANT_PERMISSIONS.GROUPS_UPDATE)
    : hasPlatformPermission(platformStaff, PLATFORM_PERMISSION_KEYS.GROUPS_UPDATE);

  const hasArchivePermission = isTenant
    ? hasTenantPermission(tenantContext?.permissions ?? [], TENANT_PERMISSIONS.GROUPS_DELETE)
    : hasPlatformPermission(platformStaff, PLATFORM_PERMISSION_KEYS.GROUPS_DELETE);

  const hasManageMembersPermission = isTenant
    ? hasTenantPermission(
        tenantContext?.permissions ?? [],
        TENANT_PERMISSIONS.GROUPS_MANAGE_MEMBERS,
      )
    : hasPlatformPermission(platformStaff, PLATFORM_PERMISSION_KEYS.GROUPS_MANAGE_MEMBERS);

  // Group Details Query
  const { data: tenantGroup, isLoading: loadingTenantGroup } = useTenantGroup(
    isTenant ? activeTenantId : undefined,
    isTenant ? groupId : undefined,
  );

  const { data: platformGroup, isLoading: loadingPlatformGroup } = usePlatformGroup(
    !isTenant ? groupId : undefined,
  );

  const group = isTenant ? tenantGroup : platformGroup;
  const isLoading = isTenant ? loadingTenantGroup : loadingPlatformGroup;
  const canEdit =
    hasEditPermission && (!isTenant || (policyUpdate && tenantGroup?.canUpdate === true));
  const canArchive =
    hasArchivePermission && (!isTenant || (policyDelete && tenantGroup?.canDelete === true));
  const canManageMembers =
    hasManageMembersPermission &&
    (!isTenant || (policyUpdate && tenantGroup?.canManageMembers === true));

  // Group Members Query
  const { data: tenantMembersData, isLoading: loadingTenantMembers } = useTenantGroupMembers(
    isTenant ? activeTenantId : undefined,
    isTenant ? groupId : undefined,
    {
      page: 1,
      limit: 100,
    },
  );

  const { data: platformMembersData, isLoading: loadingPlatformMembers } = usePlatformGroupMembers(
    !isTenant ? groupId : undefined,
    {
      page: 1,
      limit: 100,
    },
  );

  const members = useMemo(
    () => (isTenant ? (tenantMembersData?.items ?? []) : (platformMembersData?.items ?? [])),
    [isTenant, tenantMembersData, platformMembersData],
  );
  const isLoadingMembers = isTenant ? loadingTenantMembers : loadingPlatformMembers;

  // Candidate members for inline assignment
  const { data: allTenantMembers = [] } = useTenantMembers(isTenant ? activeTenantId : undefined);
  const { data: allStaffData } = useStaffList({ limit: 100 }, { enabled: !isTenant });

  // Existing assigned member IDs
  const assignedMemberIds = useMemo(() => {
    return new Set(
      members.map((m: TenantGroupMember | PlatformGroupMember) =>
        "userId" in m ? m.userId : m.staffId,
      ),
    );
  }, [members]);

  const candidates = useMemo(() => {
    if (scope === "TENANT") {
      return (allTenantMembers ?? [])
        .filter((m) => m?.status === "ACTIVE" && !assignedMemberIds.has(m?.userId ?? m?.id))
        .map((m) => ({
          id: m?.userId ?? m?.id,
          name: m?.name ?? "Unknown",
          email: m?.email ?? "",
        }));
    }
    return (allStaffData?.items ?? [])
      .filter((s) => s?.status === "ACTIVE" && !assignedMemberIds.has(s?.id))
      .map((s) => ({
        id: s?.id,
        name: s?.displayName ?? "Unknown",
        email: s?.email ?? "",
      }));
  }, [scope, allTenantMembers, allStaffData, assignedMemberIds]);

  // Mutations
  const archiveTenantGroupMutation = useArchiveTenantGroup(activeTenantId);
  const archivePlatformGroupMutation = useArchivePlatformGroup();
  const deleteTenantGroupMutation = useDeleteTenantGroupPermanent(activeTenantId);
  const deletePlatformGroupMutation = useDeletePlatformGroupPermanent();
  const addTenantMembersMutation = useAddTenantGroupMembers(activeTenantId);
  const addPlatformMembersMutation = useAddPlatformGroupMembers();
  const removeTenantMemberMutation = useRemoveTenantGroupMember(activeTenantId);
  const removePlatformMemberMutation = useRemovePlatformGroupMember();

  // Inline assignment panel state
  const [isAssigningOpen, setIsAssigningOpen] = useState(false);
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);
  const [candidateSearch, setCandidateSearch] = useState("");

  // Confirmation modals state
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<{ id: string; name: string } | null>(null);
  const [memberSearch, setMemberSearch] = useState("");

  const defaultBackHref =
    backHref ?? (scope === "TENANT" ? tenantHref(TENANT_PATHS.GROUPS) : PLATFORM_ROUTES.GROUPS);

  const editHref =
    scope === "TENANT"
      ? tenantHref(TENANT_PATHS.GROUP_EDIT(groupId))
      : PLATFORM_ROUTES.GROUP_EDIT(groupId);

  const filteredMembers = useMemo(() => {
    if (!memberSearch.trim()) return members;
    const term = memberSearch.toLowerCase();
    return members.filter((m: TenantGroupMember | PlatformGroupMember) => {
      const name = "name" in m ? m.name : m.displayName;
      const email = m.email ?? "";
      return name.toLowerCase().includes(term) || email.toLowerCase().includes(term);
    });
  }, [members, memberSearch]);

  const filteredCandidates = useMemo(() => {
    if (!candidateSearch.trim()) return candidates;
    const term = candidateSearch.toLowerCase();
    return candidates.filter(
      (c) => c.name.toLowerCase().includes(term) || c.email.toLowerCase().includes(term),
    );
  }, [candidates, candidateSearch]);

  const toggleCandidate = (id: string) => {
    setSelectedCandidateIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleArchive = async () => {
    try {
      if (scope === "TENANT") {
        await archiveTenantGroupMutation.mutateAsync(groupId);
      } else {
        await archivePlatformGroupMutation.mutateAsync(groupId);
      }
      toast.success(`Group "${group?.name}" archived successfully.`);
      setArchiveDialogOpen(false);
      router.push(defaultBackHref);
    } catch {
      toast.error("Failed to archive user group.");
    }
  };

  const handleDeletePermanent = async () => {
    try {
      if (scope === "TENANT") {
        await deleteTenantGroupMutation.mutateAsync(groupId);
      } else {
        await deletePlatformGroupMutation.mutateAsync(groupId);
      }
      toast.success(`Group "${group?.name}" permanently deleted.`);
      setDeleteDialogOpen(false);
      router.push(defaultBackHref);
    } catch {
      toast.error("Failed to permanently delete group.");
    }
  };

  const handleRemoveMember = async () => {
    if (!memberToRemove) return;
    try {
      if (scope === "TENANT") {
        await removeTenantMemberMutation.mutateAsync({ groupId, userId: memberToRemove.id });
      } else {
        await removePlatformMemberMutation.mutateAsync({ groupId, staffId: memberToRemove.id });
      }
      toast.success(`${memberToRemove.name} removed from this group.`);
      setMemberToRemove(null);
    } catch {
      toast.error("Failed to remove member from group.");
    }
  };

  const handleAssignSelected = async () => {
    if (selectedCandidateIds.length === 0) return;
    try {
      if (scope === "TENANT") {
        await addTenantMembersMutation.mutateAsync({ groupId, userIds: selectedCandidateIds });
      } else {
        await addPlatformMembersMutation.mutateAsync({ groupId, staffIds: selectedCandidateIds });
      }
      toast.success(`Assigned ${selectedCandidateIds.length} members to ${group?.name}.`);
      setSelectedCandidateIds([]);
      setIsAssigningOpen(false);
    } catch {
      toast.error("Failed to assign members.");
    }
  };

  // Group Role Bindings, Policies & Contributed Permissions
  const canAssignRoles = isTenant
    ? policyUpdate &&
      tenantGroup?.canAssignRoles === true &&
      hasTenantPermission(tenantContext?.permissions ?? [], TENANT_PERMISSIONS.GROUPS_ASSIGN_ROLES)
    : hasPlatformPermission(platformStaff, PLATFORM_PERMISSION_KEYS.GROUPS_UPDATE) ||
      hasPlatformPermission(platformStaff, PLATFORM_PERMISSION_KEYS.ROLES_MANAGE);

  const canAssignPolicies = isTenant
    ? policyUpdate &&
      tenantGroup?.canAssignPolicies === true &&
      (hasTenantPermission(
        tenantContext?.permissions ?? [],
        TENANT_PERMISSIONS.GROUPS_ASSIGN_ROLES,
      ) ||
        hasTenantPermission(tenantContext?.permissions ?? [], TENANT_PERMISSIONS.POLICIES_UPDATE))
    : hasPlatformPermission(platformStaff, PLATFORM_PERMISSION_KEYS.GROUPS_UPDATE) ||
      hasPlatformPermission(platformStaff, PLATFORM_PERMISSION_KEYS.ROLES_MANAGE);

  const { data: tenantGroupRoles = [], isLoading: loadingTenantGroupRoles } = useTenantGroupRoles(
    isTenant ? activeTenantId : undefined,
    isTenant ? groupId : undefined,
  );
  const { data: platformGroupRoles = [], isLoading: loadingPlatformGroupRoles } =
    usePlatformGroupRoles(!isTenant ? groupId : undefined);
  const groupRoles = isTenant ? tenantGroupRoles : platformGroupRoles;
  const loadingGroupRoles = isTenant ? loadingTenantGroupRoles : loadingPlatformGroupRoles;

  const { data: tenantGroupPermissionsData, isLoading: loadingTenantGroupPermissions } =
    useTenantGroupPermissions(
      isTenant ? activeTenantId : undefined,
      isTenant ? groupId : undefined,
    );
  const { data: platformGroupPermissionsData, isLoading: loadingPlatformGroupPermissions } =
    usePlatformGroupPermissions(!isTenant ? groupId : undefined);
  const groupPermissionsData = isTenant ? tenantGroupPermissionsData : platformGroupPermissionsData;
  const loadingGroupPermissions = isTenant
    ? loadingTenantGroupPermissions
    : loadingPlatformGroupPermissions;

  const { data: tenantGroupPoliciesData, isLoading: loadingTenantGroupPolicies } =
    useTenantGroupPolicies(isTenant ? activeTenantId : undefined, isTenant ? groupId : undefined);
  const { data: platformGroupPoliciesData, isLoading: loadingPlatformGroupPolicies } =
    usePlatformGroupPolicies(!isTenant ? groupId : undefined);
  const groupPoliciesData = isTenant ? tenantGroupPoliciesData : platformGroupPoliciesData;
  const loadingGroupPolicies = isTenant ? loadingTenantGroupPolicies : loadingPlatformGroupPolicies;

  const directPolicies = groupPoliciesData?.directPolicies ?? [];
  const inheritedRolePolicies = groupPoliciesData?.inheritedRolePolicies ?? [];
  const totalPoliciesCount = directPolicies.length + inheritedRolePolicies.length;

  const unbindTenantGroupRoleMutation = useUnbindTenantGroupRole(activeTenantId);
  const unbindPlatformGroupRoleMutation = useUnbindPlatformGroupRole();
  const unbindTenantGroupPolicyMutation = useUnbindTenantGroupPolicy(activeTenantId);
  const unbindPlatformGroupPolicyMutation = useUnbindPlatformGroupPolicy();

  const [isAssignRoleModalOpen, setIsAssignRoleModalOpen] = useState(false);
  const [roleToUnbind, setRoleToUnbind] = useState<{ id: string; name: string } | null>(null);
  const [isAssignPolicyModalOpen, setIsAssignPolicyModalOpen] = useState(false);
  const [policyToUnbind, setPolicyToUnbind] = useState<{ id: string; name: string } | null>(null);

  const handleUnbindRole = async () => {
    if (!roleToUnbind) return;
    try {
      if (isTenant) {
        await unbindTenantGroupRoleMutation.mutateAsync({ groupId, roleId: roleToUnbind.id });
      } else {
        await unbindPlatformGroupRoleMutation.mutateAsync({ groupId, roleId: roleToUnbind.id });
      }
      toast.success(`Role "${roleToUnbind.name}" unbound successfully.`);
      setRoleToUnbind(null);
    } catch {
      toast.error("Failed to unbind role.");
    }
  };

  const handleUnbindPolicy = async () => {
    if (!policyToUnbind) return;
    try {
      if (isTenant) {
        await unbindTenantGroupPolicyMutation.mutateAsync({
          groupId,
          policyId: policyToUnbind.id,
        });
      } else {
        await unbindPlatformGroupPolicyMutation.mutateAsync({
          groupId,
          policyId: policyToUnbind.id,
        });
      }
      toast.success(`Policy "${policyToUnbind.name}" unbound successfully.`);
      setPolicyToUnbind(null);
    } catch {
      toast.error("Failed to unbind policy.");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="space-y-6">
        <Button variant="outline" size="sm" asChild className="gap-2">
          <Link href={defaultBackHref}>
            <ArrowLeft className="h-4 w-4" />
            Back to Groups
          </Link>
        </Button>
        <Card className="rounded-2xl border p-12 text-center">
          <Users className="text-muted-foreground/60 mx-auto h-12 w-12" />
          <h2 className="mt-4 text-lg font-semibold">User Group Not Found</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            This group may have been removed or you do not have permission to access it.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6">
      {/* Back button & Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <Button variant="outline" size="sm" asChild className="shrink-0 gap-2">
          <Link href={defaultBackHref}>
            <ArrowLeft className="h-4 w-4" />
            Back to Groups
          </Link>
        </Button>
        <span className="text-muted-foreground text-sm font-medium">/</span>
        <span className="truncate text-sm font-medium">{group.name}</span>
      </div>

      {/* Group Header Hero Card */}
      <Card className="border-border/80 bg-card/60 overflow-hidden rounded-2xl shadow-xs">
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <div className="border-primary bg-primary/10 text-primary dark:border-primary/40 dark:bg-primary/10 dark:text-primary flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border text-lg font-bold sm:h-14 sm:w-14 sm:text-xl">
                {group.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight break-words sm:text-2xl">
                    {group.name}
                  </h1>
                  <Badge variant="outline" className="font-mono text-xs">
                    {group.slug}
                  </Badge>
                  <GroupStatusBadge status={group.status} />
                  <Badge variant="secondary" className="gap-1 font-mono text-xs">
                    <Lock className="h-2.5 w-2.5" />
                    {group.scope}
                  </Badge>
                </div>
                <p className="text-muted-foreground max-w-2xl text-sm">
                  {group.description || "No description provided for this user group."}
                </p>
                <div className="text-muted-foreground flex flex-wrap items-center gap-4 pt-2 text-xs">
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {members.length} {members.length === 1 ? "member" : "members"}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Created {formatDateOnly(group.createdAt)}
                  </span>
                  {scope === "TENANT" && activeTenant && (
                    <span className="flex items-center gap-1">
                      <Globe className="h-3.5 w-3.5" />
                      {activeTenant.name}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Actions (All full-page links or confirmation modals) */}
            <div className="flex flex-wrap items-center gap-2">
              {canManageMembers && group.status === "ACTIVE" && (
                <Button
                  onClick={() => setIsAssigningOpen((prev) => !prev)}
                  className="gap-2 shadow-xs"
                >
                  <Plus className="h-4 w-4" /> Add Members
                </Button>
              )}
              {canEdit && (
                <Button variant="outline" asChild className="gap-2">
                  <Link href={editHref}>
                    <Edit className="h-4 w-4" /> Edit Details
                  </Link>
                </Button>
              )}
              {canArchive && group.status === "ACTIVE" && (
                <Button
                  variant="outline"
                  onClick={() => setArchiveDialogOpen(true)}
                  className="text-destructive hover:bg-destructive/10 gap-2"
                >
                  <Archive className="h-4 w-4" /> Archive Group
                </Button>
              )}
              {canArchive && (
                <Button
                  variant="destructive"
                  onClick={() => setDeleteDialogOpen(true)}
                  className="gap-2"
                >
                  <Trash2 className="h-4 w-4" /> Delete Permanently
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Details Tabs */}
      <Tabs defaultValue="overview" className="min-w-0 space-y-4">
        <TabsList className="bg-muted/70 w-full rounded-xl p-1 sm:w-fit">
          {[
            { value: "overview", label: "Overview", icon: Clock },
            { value: "members", label: `Members (${members.length})`, icon: Users },
            { value: "roles", label: `Assigned Roles (${groupRoles.length})`, icon: Shield },
            {
              value: "permissions",
              label: `Effective Permissions (${groupPermissionsData?.permissions?.length ?? 0})`,
              icon: Key,
            },
            { value: "policies", label: `Policies (${totalPoliciesCount})`, icon: ShieldCheck },
          ].map(({ value, label, icon: Icon }) => (
            <TabsTrigger key={value} value={value} className="gap-2 rounded-lg">
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Tab 1: Overview */}
        <TabsContent value="overview" className="space-y-4">
          <Card className="rounded-2xl border shadow-xs">
            <CardHeader>
              <CardTitle className="text-lg">Group Overview & Governance</CardTitle>
              <CardDescription>
                Auditable metadata, ownership, and isolation configuration for this group.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2">
                <div className="bg-muted/40 rounded-xl border p-3">
                  <dt className="text-muted-foreground font-mono text-xs uppercase">Group Name</dt>
                  <dd className="mt-1 font-semibold">{group.name}</dd>
                </div>
                <div className="bg-muted/40 rounded-xl border p-3">
                  <dt className="text-muted-foreground font-mono text-xs uppercase">
                    Slug Identifier
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold">{group.slug}</dd>
                </div>
                <div className="bg-muted/40 rounded-xl border p-3">
                  <dt className="text-muted-foreground font-mono text-xs uppercase">
                    Scope Policy
                  </dt>
                  <dd className="mt-1 flex items-center gap-2">
                    <Badge variant="outline">{group.scope}</Badge>
                    <span className="text-muted-foreground text-xs">
                      {group.scope === "TENANT"
                        ? "Restricted strictly to active members of owning tenant"
                        : "Platform operator isolation"}
                    </span>
                  </dd>
                </div>
                <div className="bg-muted/40 rounded-xl border p-3">
                  <dt className="text-muted-foreground font-mono text-xs uppercase">
                    Lifecycle Status
                  </dt>
                  <dd className="mt-1 flex items-center gap-2">
                    <GroupStatusBadge status={group.status} />
                  </dd>
                </div>
                <div className="bg-muted/40 min-w-0 rounded-xl border p-3">
                  <dt className="text-muted-foreground font-mono text-xs uppercase">Group ID</dt>
                  <dd className="text-muted-foreground mt-1 font-mono text-xs break-all">
                    {group.id}
                  </dd>
                </div>
                <div className="bg-muted/40 min-w-0 rounded-xl border p-3">
                  <dt className="text-muted-foreground font-mono text-xs uppercase">
                    {isTenant ? "Workspace" : "Scope"}
                  </dt>
                  <dd className="mt-1 text-sm font-medium break-words">
                    {isTenant
                      ? (activeTenant?.name ?? group.tenantId ?? "Organization Workspace")
                      : "Platform Scope"}
                  </dd>
                </div>
                <div className="bg-muted/40 rounded-xl border p-3">
                  <dt className="text-muted-foreground font-mono text-xs uppercase">Created At</dt>
                  <dd className="mt-1 text-sm">{formatDate(group.createdAt)}</dd>
                </div>
                <div className="bg-muted/40 rounded-xl border p-3">
                  <dt className="text-muted-foreground font-mono text-xs uppercase">
                    Last Updated
                  </dt>
                  <dd className="mt-1 text-sm">{formatDate(group.updatedAt)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 1: Members */}
        <TabsContent value="members" className="space-y-4">
          {/* Inline Member Assignment Panel (Replaces popup modal) */}
          {isAssigningOpen && (
            <Card className="border-border/80 bg-muted/20 rounded-2xl border p-5">
              <div className="flex items-center justify-between pb-3">
                <div>
                  <h3 className="text-base font-semibold">Assign Members to {group.name}</h3>
                  <p className="text-muted-foreground text-xs">
                    Select active accounts to add to this group.
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsAssigningOpen(false)}
                  className="h-8 w-8"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="space-y-3 pt-2">
                <div className="relative">
                  <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                  <Input
                    placeholder="Search candidate members..."
                    value={candidateSearch}
                    onChange={(e) => setCandidateSearch(e.target.value)}
                    className="h-9 pl-9 text-sm"
                  />
                </div>

                <div className="divide-border max-h-56 divide-y overflow-y-auto rounded-xl border">
                  {filteredCandidates.length === 0 ? (
                    <div className="text-muted-foreground p-4 text-center text-xs">
                      {candidates.length === 0
                        ? "All active members are already assigned to this group."
                        : "No candidate members matched your search."}
                    </div>
                  ) : (
                    filteredCandidates.map((c) => {
                      const isSelected = selectedCandidateIds.includes(c.id);
                      return (
                        <div
                          key={c.id}
                          onClick={() => toggleCandidate(c.id)}
                          className="hover:bg-muted/40 flex cursor-pointer items-center justify-between p-2.5 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => toggleCandidate(c.id)}
                            />
                            <div>
                              <div className="text-sm font-medium">{c.name}</div>
                              <div className="text-muted-foreground text-xs">{c.email}</div>
                            </div>
                          </div>
                          {isSelected && (
                            <Badge variant="outline" className="text-primary text-xs">
                              Selected
                            </Badge>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsAssigningOpen(false);
                      setSelectedCandidateIds([]);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleAssignSelected}
                    disabled={
                      selectedCandidateIds.length === 0 ||
                      addTenantMembersMutation.isPending ||
                      addPlatformMembersMutation.isPending
                    }
                  >
                    {addTenantMembersMutation.isPending || addPlatformMembersMutation.isPending
                      ? "Assigning..."
                      : `Assign (${selectedCandidateIds.length}) Selected`}
                  </Button>
                </div>
              </div>
            </Card>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative max-w-sm flex-1">
              <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
              <Input
                placeholder="Search assigned members..."
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                className="h-10 pl-9"
              />
            </div>
            {canManageMembers && group.status === "ACTIVE" && !isAssigningOpen && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAssigningOpen(true)}
                className="gap-2"
              >
                <Plus className="h-3.5 w-3.5" /> Assign More Members
              </Button>
            )}
          </div>

          <div className="bg-card/40 overflow-hidden rounded-2xl border shadow-xs">
            <DataTable
              label="group details page"
              rows={filteredMembers}
              getRowId={(m: TenantGroupMember | PlatformGroupMember) => m.id ?? ""}
              loading={isLoadingMembers}
              emptyState={null}
              columns={[
                {
                  id: "column-0",
                  heading: <>Member</>,
                  cell: (m: TenantGroupMember | PlatformGroupMember) => {
                    const name = "name" in m ? m.name : m.displayName;

                    return (
                      <>
                        <div className="flex items-center gap-3">
                          <div className="bg-primary/10 text-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                            {name.slice(0, 1).toUpperCase()}
                          </div>
                          <div className="font-medium">{name}</div>
                        </div>
                      </>
                    );
                  },
                },
                {
                  id: "column-1",
                  heading: <>Email</>,
                  className: "text-muted-foreground font-mono text-xs",
                  cell: (m: TenantGroupMember | PlatformGroupMember) => {
                    const email = m.email || "—";
                    return <>{email}</>;
                  },
                },
                {
                  id: "column-2",
                  heading: <>Date Added</>,
                  className: "text-muted-foreground text-xs",
                  cell: (m: TenantGroupMember | PlatformGroupMember) => {
                    const addedAt = m.joinedGroupAt ? formatDateOnly(m.joinedGroupAt) : "—";
                    return <>{addedAt}</>;
                  },
                },
                ...(canManageMembers && group.status === "ACTIVE"
                  ? [
                      {
                        id: "column-3",
                        heading: <>Action</>,
                        className: "text-right",
                        cell: (m: TenantGroupMember | PlatformGroupMember) => {
                          const memberId = "userId" in m ? (m.userId ?? m.id) : (m.staffId ?? m.id);
                          const name = "name" in m ? m.name : m.displayName;

                          return (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setMemberToRemove({ id: memberId, name })}
                                className="text-muted-foreground hover:text-destructive h-8 w-8 p-0"
                                title="Remove member from group"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          );
                        },
                      },
                    ]
                  : []),
              ]}
            />
          </div>
        </TabsContent>

        {/* Tab: Assigned Roles */}
        <TabsContent value="roles" className="space-y-4">
          <Card className="rounded-2xl border shadow-xs">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-lg">Assigned Roles</CardTitle>
                <CardDescription>
                  {groupRoles.length} {groupRoles.length === 1 ? "role" : "roles"}
                </CardDescription>
              </div>
              {canAssignRoles && group.status === "ACTIVE" && (
                <Button onClick={() => setIsAssignRoleModalOpen(true)} size="sm" className="gap-2">
                  <Plus className="h-4 w-4" /> Assign Role to Group
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
              {loadingGroupRoles ? (
                <div className="flex h-32 items-center justify-center">
                  <Loader2 className="text-muted-foreground h-6 w-6 animate-spin" />
                </div>
              ) : groupRoles.length === 0 ? (
                <div className="text-muted-foreground rounded-xl border border-dashed p-8 text-center text-sm">
                  No roles assigned to this group yet. Active members inherit zero permissions from
                  this group until a role is assigned.
                </div>
              ) : (
                <div className="space-y-3">
                  {groupRoles.map((role) => (
                    <Card
                      key={role.id}
                      className="rounded-xl border p-4 shadow-xs transition-shadow hover:shadow-sm"
                    >
                      <div className="flex flex-col gap-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2.5">
                              <h4 className="text-foreground text-sm font-semibold">{role.name}</h4>
                              {role.isActive ? (
                                <Badge
                                  variant="outline"
                                  className="border-success/30 bg-success/10 text-success dark:bg-success/10 dark:text-success text-xs"
                                >
                                  Active
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="border-warning/30 bg-warning/10 text-warning dark:bg-warning/10 dark:text-warning text-xs"
                                >
                                  Disabled
                                </Badge>
                              )}
                              {role.isSystem && (
                                <Badge variant="secondary" className="text-xs">
                                  System
                                </Badge>
                              )}
                            </div>
                            {role.description && (
                              <p className="text-muted-foreground mt-0.5 line-clamp-1 text-xs">
                                {role.description}
                              </p>
                            )}
                          </div>

                          {canAssignRoles && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setRoleToUnbind({ id: role.id, name: role.name })}
                              className="text-muted-foreground hover:text-destructive h-8 w-8 p-0"
                              title="Unbind role from group"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>

                        {/* Permissions summary, formatted as: Leads: Read, Create, Update · Reports: Read */}
                        <div className="text-muted-foreground text-xs font-medium">
                          {formatPermissionsSummary(role.permissions)}
                        </div>

                        {/* Inheritance Banner: Assigned: 12 members inherit this role */}
                        <div className="bg-muted/40 text-muted-foreground flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs">
                          <Users className="text-primary/70 h-3.5 w-3.5 shrink-0" />
                          <span>
                            Assigned: <strong>{members.length}</strong>{" "}
                            {members.length === 1 ? "member inherits" : "members inherit"} this role
                          </span>
                        </div>
                      </div>
                    </Card>
                  ))}

                  {canAssignRoles && group.status === "ACTIVE" && (
                    <div className="pt-2">
                      <Button
                        variant="outline"
                        onClick={() => setIsAssignRoleModalOpen(true)}
                        size="sm"
                        className="gap-2"
                      >
                        <Plus className="h-4 w-4" /> Assign Role to Group
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab: Contributed Permissions */}
        <TabsContent value="permissions" className="space-y-4">
          <Card className="rounded-2xl border shadow-xs">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">Contributed Permissions</CardTitle>
                  <CardDescription>
                    Aggregated permissions granted to members via this group&apos;s active roles.
                  </CardDescription>
                </div>
                <Badge variant="outline" className="gap-1.5 font-mono text-xs">
                  <CheckCircle2 className="text-success h-3.5 w-3.5" />
                  {groupPermissionsData?.permissions?.length ?? 0} granted
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {group.status === "ARCHIVED" ? (
                <div className="border-warning bg-warning/10 text-warning dark:border-warning/40 dark:bg-warning/10 dark:text-warning flex items-center gap-3 rounded-xl border p-4">
                  <ShieldAlert className="h-5 w-5 shrink-0" />
                  <p className="text-sm">
                    This group is <strong>ARCHIVED</strong>. Inactive groups contribute 0 active
                    permissions to members regardless of assigned roles.
                  </p>
                </div>
              ) : (
                <div className="bg-muted/40 text-muted-foreground rounded-xl border p-4 text-xs">
                  Active groups dynamically contribute their bound roles to workspace members with
                  an active status. Effective permissions equal the union of direct role assignments
                  and active group roles (<code>P_effective = P_direct ∪ P_active_group_roles</code>
                  ).
                </div>
              )}

              {loadingGroupPermissions ? (
                <div className="flex h-32 items-center justify-center">
                  <Loader2 className="text-muted-foreground h-6 w-6 animate-spin" />
                </div>
              ) : (groupPermissionsData?.permissions?.length ?? 0) === 0 ? (
                <div className="text-muted-foreground rounded-xl border border-dashed p-8 text-center text-sm">
                  No permissions contributed by this group. Bind one or more active roles to grant
                  permissions.
                </div>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {groupPermissionsData?.permissions?.map((permissionKey) => (
                    <div
                      key={permissionKey}
                      className="bg-background flex items-center gap-2 rounded-lg border p-2.5 font-mono text-xs shadow-2xs"
                    >
                      <Key className="text-primary h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{permissionKey}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab: PBAC Policies */}
        <TabsContent value="policies" className="space-y-4">
          <Card className="rounded-2xl border shadow-xs">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-lg">Group Security Policies</CardTitle>
                <CardDescription>
                  Fine-grained allow/deny ABAC rules applied directly to this group or inherited
                  from bound roles.
                </CardDescription>
              </div>
              {canAssignPolicies && group.status === "ACTIVE" && (
                <Button
                  onClick={() => setIsAssignPolicyModalOpen(true)}
                  size="sm"
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" /> Assign Policy to Group
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-5 pt-0">
              {loadingGroupPolicies ? (
                <div className="flex h-32 items-center justify-center">
                  <Loader2 className="text-muted-foreground h-6 w-6 animate-spin" />
                </div>
              ) : (
                <>
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-semibold tracking-wider uppercase">
                        Direct Group Policies ({directPolicies.length})
                      </h4>
                    </div>
                    {directPolicies.length === 0 ? (
                      <div className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-xs">
                        No direct PBAC policies bound to this group. Bind a policy to enforce
                        group-specific allow/deny conditions without creating another role.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {directPolicies.map((policy) => {
                          const isDeny = policy.effect === "deny";
                          return (
                            <div
                              key={policy.id}
                              className="bg-background flex items-start justify-between gap-3 rounded-xl border p-3.5"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold">{policy.name}</span>
                                  <Badge
                                    variant="outline"
                                    className={
                                      isDeny
                                        ? "border-destructive/40 bg-destructive/10 text-destructive dark:bg-destructive/10 dark:text-destructive font-mono text-xs uppercase"
                                        : "border-success/40 bg-success/10 text-success dark:bg-success/10 dark:text-success font-mono text-xs uppercase"
                                    }
                                  >
                                    {policy.effect}
                                  </Badge>
                                  <Badge variant="secondary" className="font-mono text-xs">
                                    {policy.resource}:{policy.action}
                                  </Badge>
                                  <Badge variant="outline" className="font-mono text-xs">
                                    Priority {policy.priority}
                                  </Badge>
                                </div>
                                {policy.description && (
                                  <p className="text-muted-foreground text-xs">
                                    {policy.description}
                                  </p>
                                )}
                              </div>

                              {canAssignPolicies && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    setPolicyToUnbind({ id: policy.id, name: policy.name })
                                  }
                                  className="text-muted-foreground hover:text-destructive h-8 w-8 p-0"
                                  title="Unbind policy from group"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5 border-t pt-4">
                    <h4 className="text-xs font-semibold tracking-wider uppercase">
                      Inherited via Assigned Roles ({inheritedRolePolicies.length})
                    </h4>
                    {inheritedRolePolicies.length === 0 ? (
                      <div className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-xs">
                        No PBAC policies are attached to the roles currently bound to this group.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {inheritedRolePolicies.map((item) => {
                          const isDeny = item.policy.effect === "deny";
                          return (
                            <div
                              key={`${item.roleId}-${item.policy.id}`}
                              className="bg-muted/20 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold">{item.policy.name}</span>
                                  <Badge
                                    variant="outline"
                                    className={
                                      isDeny
                                        ? "border-destructive/40 bg-destructive/10 text-destructive dark:bg-destructive/10 dark:text-destructive font-mono text-xs uppercase"
                                        : "border-success/40 bg-success/10 text-success dark:bg-success/10 dark:text-success font-mono text-xs uppercase"
                                    }
                                  >
                                    {item.policy.effect}
                                  </Badge>
                                  <Badge variant="secondary" className="font-mono text-xs">
                                    {item.policy.resource}:{item.policy.action}
                                  </Badge>
                                  <Badge variant="outline" className="font-mono text-xs">
                                    Priority {item.policy.priority}
                                  </Badge>
                                </div>
                                {item.policy.description && (
                                  <p className="text-muted-foreground text-xs">
                                    {item.policy.description}
                                  </p>
                                )}
                              </div>
                              <Badge variant="outline" className="gap-1 font-mono text-xs">
                                <Shield className="h-3 w-3" />
                                via {item.roleName}
                              </Badge>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Assign Role to Group Dialog */}
      <AssignGroupRolesDialog
        open={isAssignRoleModalOpen}
        onOpenChange={setIsAssignRoleModalOpen}
        groupId={groupId}
        groupName={group.name}
        scope={scope}
        tenantId={activeTenantId}
        alreadyBoundRoleIds={groupRoles.map((r) => r.id)}
      />

      {/* Assign Policy to Group Dialog */}
      <AssignGroupPoliciesDialog
        open={isAssignPolicyModalOpen}
        onOpenChange={setIsAssignPolicyModalOpen}
        groupId={groupId}
        groupName={group.name}
        scope={scope}
        tenantId={activeTenantId}
        alreadyBoundPolicyIds={directPolicies.map((p) => p.id)}
      />

      {/* Confirm Archive Dialog (Destructive confirmation only) */}
      <ConfirmDialog
        open={archiveDialogOpen}
        onOpenChange={setArchiveDialogOpen}
        title="Archive User Group"
        description={`Are you sure you want to archive "${group.name}"? Group members will remain assigned for auditing history, but the group will be deactivated.`}
        confirmLabel="Archive Group"
        destructive
        onConfirm={handleArchive}
        pending={
          scope === "TENANT"
            ? archiveTenantGroupMutation.isPending
            : archivePlatformGroupMutation.isPending
        }
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={(open) =>
          !deleteTenantGroupMutation.isPending &&
          !deletePlatformGroupMutation.isPending &&
          setDeleteDialogOpen(open)
        }
        title="Permanently Delete Group"
        description={`Permanently delete "${group.name}"? All member, role, and policy bindings will be removed and cannot be undone.`}
        confirmLabel="Delete Permanently"
        destructive
        onConfirm={handleDeletePermanent}
        pending={
          scope === "TENANT"
            ? deleteTenantGroupMutation.isPending
            : deletePlatformGroupMutation.isPending
        }
      />

      {/* Confirm Remove Member Dialog (Destructive confirmation only) */}
      <ConfirmDialog
        open={Boolean(memberToRemove)}
        onOpenChange={(open) => !open && setMemberToRemove(null)}
        title="Remove Group Member"
        description={`Are you sure you want to remove "${memberToRemove?.name}" from "${group.name}"?`}
        confirmLabel="Remove Member"
        destructive
        onConfirm={handleRemoveMember}
        pending={
          scope === "TENANT"
            ? removeTenantMemberMutation.isPending
            : removePlatformMemberMutation.isPending
        }
      />

      {/* Confirm Unbind Role Dialog (Destructive confirmation only) */}
      <ConfirmDialog
        open={Boolean(roleToUnbind)}
        onOpenChange={(open) => !open && setRoleToUnbind(null)}
        title="Unbind Role from Group"
        description={`Are you sure you want to unbind the role "${roleToUnbind?.name}" from "${group.name}"? Members of this group will no longer receive permissions from this role (unless granted via another group or direct assignment).`}
        confirmLabel="Unbind Role"
        destructive
        onConfirm={handleUnbindRole}
        pending={
          isTenant
            ? unbindTenantGroupRoleMutation.isPending
            : unbindPlatformGroupRoleMutation.isPending
        }
      />

      {/* Confirm Unbind Policy Dialog */}
      <ConfirmDialog
        open={Boolean(policyToUnbind)}
        onOpenChange={(open) => !open && setPolicyToUnbind(null)}
        title="Unbind Policy from Group"
        description={`Are you sure you want to unbind the policy "${policyToUnbind?.name}" from "${group.name}"? Direct group policy rules will stop applying to members of this group.`}
        confirmLabel="Unbind Policy"
        destructive
        onConfirm={handleUnbindPolicy}
        pending={
          isTenant
            ? unbindTenantGroupPolicyMutation.isPending
            : unbindPlatformGroupPolicyMutation.isPending
        }
      />
    </div>
  );
}
