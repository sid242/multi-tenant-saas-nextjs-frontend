"use client";

import { useMemo, useState } from "react";
import { PlusIcon, SearchIcon, ShieldCheck, XIcon } from "lucide-react";
import { toast } from "sonner";

import { useConfirmation } from "@/components/molecules/confirmation";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { PageHeader } from "@/components/molecules/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CloneRoleDialog,
  CreateRoleDialog,
  EditRoleDialog,
  RoleCard,
  RoleStatsCards,
  useCloneTenantRole,
  useCreateTenantRole,
  useDeleteTenantRole,
  useModules,
  usePermissions,
  useTenantRoles,
  useUpdateTenantRole,
  type Role,
  type UpdateRoleInput,
} from "@/features/access/rbac";
import { TENANT_PERMISSIONS, TenantPermissionGate, useActiveTenant } from "@/features/tenants";
import { getErrorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

/** Renders the roles page component. */
export default function RolesPage() {
  const { activeTenant, activeTenantId } = useActiveTenant();
  const {
    data: roles = [],
    isLoading: rolesLoading,
    isError: rolesError,
    error: rolesErrorObj,
    refetch: refetchRoles,
  } = useTenantRoles(activeTenantId);
  const { data: rawModules = [] } = useModules();
  const { data: rawPermissions = [] } = usePermissions();

  const createRoleMutation = useCreateTenantRole(activeTenantId ?? "");
  const updateRoleMutation = useUpdateTenantRole(activeTenantId ?? "");
  const deleteRoleMutation = useDeleteTenantRole(activeTenantId ?? "");
  const cloneRoleMutation = useCloneTenantRole(activeTenantId ?? "");
  const { confirm, confirmationDialog } = useConfirmation();

  const [createOpen, setCreateOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [cloningRole, setCloningRole] = useState<Role | null>(null);
  const [filters, setFilters] = useState<{ search: string; type: "ALL" | "SYSTEM" | "CUSTOM" }>({
    search: "",
    type: "ALL",
  });

  const handleCreateRole = async (data: {
    name: string;
    code?: string;
    description?: string;
    permissions: string[];
  }) => {
    if (!activeTenantId) return;
    try {
      await createRoleMutation.mutateAsync(data);
      toast.success(`Role "${data.name}" created successfully!`);
      setCreateOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to create role. Please try again."));
      throw err;
    }
  };

  const handleUpdateRole = async (roleId: string, data: UpdateRoleInput) => {
    if (!activeTenantId) return;
    try {
      await updateRoleMutation.mutateAsync({ roleId, input: data });
      toast.success(`Role "${data.name ?? editingRole?.name ?? "Custom role"}" updated!`);
      setEditingRole(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update role. Please try again."));
      throw err;
    }
  };

  const handleCloneRole = async (roleId: string, data: { name: string; description?: string }) => {
    if (!activeTenantId) return;
    try {
      await cloneRoleMutation.mutateAsync({ roleId, input: data });
      toast.success(`Role "${data.name}" cloned successfully!`);
      setCloningRole(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to clone role. Please try again."));
      throw err;
    }
  };

  const handleDeleteRole = (roleId: string, name: string) => {
    if (!activeTenantId) return;
    void confirm(
      `Delete custom role "${name}"? Roles currently assigned to members or user groups cannot be deleted.`,
    ).then(async (ok) => {
      if (!ok) return;
      try {
        await deleteRoleMutation.mutateAsync(roleId);
        toast.success(`Role "${name}" removed.`);
      } catch (err) {
        toast.error(getErrorMessage(err, "Failed to delete role."));
      }
    });
  };

  const customRolesCount = useMemo(() => roles.filter((r) => !r.isSystem).length, [roles]);

  const uniqueScopesCount = useMemo(() => {
    const unique = new Set<string>();
    for (const p of rawPermissions) {
      if (p?.key) unique.add(p.key);
    }
    for (const m of rawModules) {
      for (const p of m?.permissions ?? []) {
        if (p?.key) unique.add(p.key);
      }
    }
    return unique.size;
  }, [rawPermissions, rawModules]);

  const filteredRoles = useMemo(() => {
    const term = filters.search.trim().toLowerCase();
    return roles.filter((role) => {
      if (filters.type === "SYSTEM" && !role.isSystem) return false;
      if (filters.type === "CUSTOM" && role.isSystem) return false;
      if (!term) return true;
      return (
        role.name.toLowerCase().includes(term) ||
        (role.code?.toLowerCase().includes(term) ?? false) ||
        (role.description?.toLowerCase().includes(term) ?? false) ||
        role.permissions.some((p) => p.toLowerCase().includes(term))
      );
    });
  }, [roles, filters]);

  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.ROLES_READ}>
      <div className="grid gap-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <PageHeader
            title="Dynamic RBAC & Roles"
            description={`Configure access control policies and customized permissions for ${activeTenant?.name ?? "your organization"}.`}
          />
          <TenantPermissionGate permission={TENANT_PERMISSIONS.ROLES_CREATE} hideInsteadOfBanner>
            <Button
              onClick={() => setCreateOpen(true)}
              className="w-full gap-2 shadow-sm sm:w-auto"
            >
              <PlusIcon className="size-4" /> Create Custom Role
            </Button>
          </TenantPermissionGate>
        </div>

        <RoleStatsCards
          rolesCount={roles.length}
          customRolesCount={customRolesCount}
          scopesCount={uniqueScopesCount}
          modulesCount={rawModules.length || 5}
        />

        {/* Role Search & Filter Bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-md flex-1">
            <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              aria-label="Search roles"
              placeholder="Search roles by name, code, or permission…"
              value={filters.search}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, search: event?.target?.value ?? "" }))
              }
              className="pr-9 pl-9"
            />
            {filters.search && (
              <button
                type="button"
                aria-label="Clear role search"
                onClick={() => setFilters((prev) => ({ ...prev, search: "" }))}
                className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2"
              >
                <XIcon className="size-4" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter roles by type"
            className="bg-muted/60 border-border/80 inline-flex items-center gap-1 rounded-xl border p-1"
          >
            {(
              [
                { id: "ALL", label: `All (${roles.length})` },
                { id: "SYSTEM", label: `System (${roles.length - customRolesCount})` },
                { id: "CUSTOM", label: `Custom (${customRolesCount})` },
              ] as const
            ).map((tab) => {
              const active = filters.type === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilters((prev) => ({ ...prev, type: tab.id }))}
                  className={cn(
                    "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4">
          {rolesLoading ? (
            <div role="status" aria-label="Loading roles" className="space-y-4">
              <Skeleton className="h-36 w-full rounded-2xl" />
              <Skeleton className="h-36 w-full rounded-2xl" />
              <Skeleton className="h-36 w-full rounded-2xl" />
            </div>
          ) : rolesError ? (
            <ErrorState
              message={getErrorMessage(rolesErrorObj, "Unable to load workspace roles.")}
              onRetry={() => void refetchRoles()}
            />
          ) : filteredRoles.length === 0 ? (
            <EmptyState
              icon={<ShieldCheck />}
              title={roles.length === 0 ? "No roles found" : "No matching roles"}
              description={
                roles.length === 0
                  ? "Create a custom role to grant tailored workspace permissions."
                  : "Adjust your search or role type filter."
              }
            />
          ) : (
            filteredRoles.map((role) => (
              <RoleCard
                key={role.id}
                role={role}
                onEdit={(r) => setEditingRole(r)}
                onDelete={handleDeleteRole}
                onClone={(r) => setCloningRole(r)}
              />
            ))
          )}
        </div>

        <CreateRoleDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          activeTenantName={activeTenant?.name}
          rawModules={rawModules}
          rawPermissions={rawPermissions}
          onSubmit={handleCreateRole}
          isSubmitting={createRoleMutation.isPending}
        />

        <EditRoleDialog
          open={Boolean(editingRole)}
          onOpenChange={(open) => !open && setEditingRole(null)}
          role={editingRole}
          activeTenantName={activeTenant?.name}
          rawModules={rawModules}
          rawPermissions={rawPermissions}
          onSubmit={handleUpdateRole}
          isSubmitting={updateRoleMutation.isPending}
        />

        <CloneRoleDialog
          open={Boolean(cloningRole)}
          onOpenChange={(open) => !open && setCloningRole(null)}
          role={cloningRole}
          onSubmit={handleCloneRole}
          isSubmitting={cloneRoleMutation.isPending}
        />
      </div>
      {confirmationDialog}
    </TenantPermissionGate>
  );
}
