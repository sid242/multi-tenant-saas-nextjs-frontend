"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCheckIcon, SearchIcon, ShieldAlertIcon, XIcon } from "lucide-react";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";

import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getErrorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

import {
  createRoleSchema,
  type AppModule,
  type CreateRoleInput,
  type Permission,
  type Role,
  type UpdateRoleInput,
} from "../schemas";
import { ModulePermissionCard } from "./module-permission-card";

type ActionFilter = "all" | "read" | "create" | "update" | "delete" | "manage";

const ACTION_FILTERS: readonly { id: ActionFilter; label: string }[] = [
  { id: "all", label: "All actions" },
  { id: "read", label: "Read" },
  { id: "create", label: "Create" },
  { id: "update", label: "Update" },
  { id: "delete", label: "Delete" },
  { id: "manage", label: "Manage" },
];

function matchesActionFilter(perm: Permission, filter: ActionFilter): boolean {
  if (filter === "all") return true;
  const act = (perm.action ?? perm.key.split(":")[1] ?? "").toLowerCase();
  if (filter === "read") return act === "read" || act === "view" || act === "list";
  if (filter === "create") return act === "create" || act === "write" || act === "upload";
  if (filter === "update") return act === "update" || act === "edit";
  if (filter === "delete") return act === "delete" || act === "remove";
  return ![
    "read",
    "view",
    "list",
    "create",
    "write",
    "upload",
    "update",
    "edit",
    "delete",
    "remove",
  ].includes(act);
}

function suggestRoleCode(name: string): string {
  return name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 50);
}

interface CreateRoleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeTenantName?: string;
  rawModules?: AppModule[];
  rawPermissions?: Permission[];
  onSubmit: (data: {
    name: string;
    code?: string;
    description?: string;
    permissions: string[];
  }) => Promise<void>;
  isSubmitting?: boolean;
}

/** Renders the create role dialog component. */
export function CreateRoleDialog({
  open,
  onOpenChange,
  activeTenantName,
  rawModules = [],
  rawPermissions = [],
  onSubmit,
  isSubmitting = false,
}: CreateRoleDialogProps) {
  return (
    <RoleFormDialog
      mode="create"
      open={open}
      onOpenChange={onOpenChange}
      activeTenantName={activeTenantName}
      rawModules={rawModules}
      rawPermissions={rawPermissions}
      onSubmit={onSubmit}
      isSubmitting={isSubmitting}
    />
  );
}

interface EditRoleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: Role | null;
  activeTenantName?: string;
  rawModules?: AppModule[];
  rawPermissions?: Permission[];
  onSubmit: (roleId: string, data: UpdateRoleInput) => Promise<void>;
  isSubmitting?: boolean;
}

/** Renders the edit custom role dialog component. */
export function EditRoleDialog({
  open,
  onOpenChange,
  role,
  activeTenantName,
  rawModules = [],
  rawPermissions = [],
  onSubmit,
  isSubmitting = false,
}: EditRoleDialogProps) {
  return (
    <RoleFormDialog
      mode="edit"
      role={role}
      open={open}
      onOpenChange={onOpenChange}
      activeTenantName={activeTenantName}
      rawModules={rawModules}
      rawPermissions={rawPermissions}
      onSubmit={async (data) => {
        if (!role) return;
        await onSubmit(role.id, {
          name: data.name,
          description: data.description,
          permissions: data.permissions,
        });
      }}
      isSubmitting={isSubmitting}
    />
  );
}

interface RoleFormDialogProps extends CreateRoleDialogProps {
  mode: "create" | "edit";
  role?: Role | null;
}

function RoleFormDialog({
  mode,
  role = null,
  open,
  onOpenChange,
  activeTenantName,
  rawModules = [],
  rawPermissions = [],
  onSubmit,
  isSubmitting = false,
}: RoleFormDialogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState<ActionFilter>("all");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const isEdit = mode === "edit";

  const methods = useForm<CreateRoleInput>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: {
      name: role?.name ?? "",
      code: role?.code ?? "",
      description: role?.description ?? "",
      permissions: role?.permissions ?? [],
      scope: "TENANT",
      isActive: role?.isActive ?? true,
    },
  });

  useEffect(() => {
    if (open && isEdit && role) {
      methods.reset({
        name: role.name ?? "",
        code: role.code ?? "",
        description: role.description ?? "",
        permissions: role.permissions ?? [],
        scope: "TENANT",
        isActive: role.isActive ?? true,
      });
    } else if (open && !isEdit) {
      methods.reset({
        name: "",
        code: "",
        description: "",
        permissions: [],
        scope: "TENANT",
        isActive: true,
      });
    }
  }, [open, isEdit, role, methods]);

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      methods.reset();
      setSearchQuery("");
      setActionFilter("all");
      setSubmitError(null);
    }
    onOpenChange(isOpen);
  };

  // Selected permissions synchronized via React Hook Form
  const selectedPermissions =
    useWatch({
      control: methods.control,
      name: "permissions",
    }) ?? [];

  // Harmonize modules and permissions
  const modulesWithPermissions = useMemo<AppModule[]>(() => {
    if (rawModules && rawModules.length > 0) {
      return rawModules;
    }
    const groups = new Map<string, Permission[]>();
    for (const p of rawPermissions) {
      const prefix = p?.key?.split(":")[0] ?? "general";
      const list = groups.get(prefix) ?? [];
      list.push(p);
      groups.set(prefix, list);
    }
    return Array.from(groups.entries()).map(([prefix, perms]) => ({
      id: `mod-${prefix}`,
      key: prefix,
      name: prefix.charAt(0).toUpperCase() + prefix.slice(1),
      sortOrder: 1,
      isSystem: true,
      permissions: perms,
    }));
  }, [rawModules, rawPermissions]);

  // All unique permissions flattened
  const allPermissions = useMemo<Permission[]>(() => {
    const list: Permission[] = [];
    const seen = new Set<string>();
    for (const m of modulesWithPermissions) {
      for (const p of m?.permissions ?? []) {
        if (p?.key && !seen.has(p.key)) {
          seen.add(p.key);
          list.push(p);
        }
      }
    }
    return list;
  }, [modulesWithPermissions]);

  // Filter modules and permissions by search query and action filter
  const filteredModules = useMemo(() => {
    const query = searchQuery?.trim().toLowerCase();

    return modulesWithPermissions
      .map((mod) => {
        const modMatches =
          !query ||
          mod?.name?.toLowerCase().includes(query) ||
          mod?.description?.toLowerCase().includes(query) ||
          mod?.key?.toLowerCase().includes(query);

        const matchingPerms = (mod?.permissions ?? []).filter((p) => {
          if (!matchesActionFilter(p, actionFilter)) return false;
          if (!query || modMatches) return true;
          return (
            p?.name?.toLowerCase().includes(query) ||
            p?.key?.toLowerCase().includes(query) ||
            p?.description?.toLowerCase().includes(query) ||
            p?.action?.toLowerCase().includes(query)
          );
        });

        if (matchingPerms.length > 0) {
          return {
            ...mod,
            permissions: matchingPerms,
          };
        }

        return null;
      })
      .filter((m): m is AppModule => m !== null);
  }, [modulesWithPermissions, searchQuery, actionFilter]);

  const togglePermission = (key: string) => {
    const next = selectedPermissions.includes(key)
      ? selectedPermissions.filter((k) => k !== key)
      : [...selectedPermissions, key];
    methods.setValue("permissions", next, { shouldValidate: true, shouldDirty: true });
  };

  const toggleModulePermissions = (modulePermKeys: string[]) => {
    const allSelected = modulePermKeys.every((k) => selectedPermissions.includes(k));
    const next = allSelected
      ? selectedPermissions.filter((k) => !modulePermKeys.includes(k))
      : Array.from(new Set([...selectedPermissions, ...modulePermKeys]));
    methods.setValue("permissions", next, { shouldValidate: true, shouldDirty: true });
  };

  const handleSelectAllGlobal = () => {
    const allKeys = allPermissions.map((p) => p.key);
    methods.setValue("permissions", allKeys, { shouldValidate: true, shouldDirty: true });
  };

  const handleClearAllGlobal = () => {
    methods.setValue("permissions", [], { shouldValidate: true, shouldDirty: true });
  };

  const handleFormSubmit: SubmitHandler<CreateRoleInput> = async (data) => {
    setSubmitError(null);
    try {
      await onSubmit({
        name: data.name.trim(),
        code: data.code?.trim() || undefined,
        description: data.description?.trim() || undefined,
        permissions: data.permissions,
      });
      methods.reset();
      setSearchQuery("");
      setActionFilter("all");
    } catch (err) {
      setSubmitError(
        getErrorMessage(err, "Unable to save role. Please check your permissions and try again."),
      );
    }
  };

  const permissionsError = methods.formState.errors.permissions?.message;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-2xl p-4 sm:max-w-2xl sm:p-6">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? `Edit Custom Role${role?.name ? `: ${role.name}` : ""}`
              : "Create Custom Workspace Role"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Update name, description, and module permissions for ${activeTenantName ?? "this workspace"}.`
              : `Define tailored access permissions grouped by application modules for ${activeTenantName ?? "this workspace"}.`}
          </DialogDescription>
        </DialogHeader>

        <FormWrapper methods={methods} onSubmit={handleFormSubmit} className="grid gap-5 py-2">
          {submitError && (
            <Alert variant="destructive">
              <ShieldAlertIcon className="size-4" />
              <AlertDescription className="text-xs">{submitError}</AlertDescription>
            </Alert>
          )}

          {/* Role Metadata Inputs */}
          <div className={isEdit ? "grid gap-3 sm:grid-cols-2" : "grid gap-3 sm:grid-cols-3"}>
            <ControlledInput
              name="name"
              label="Role Name"
              placeholder="e.g. Storage Manager"
              required
              handleChange={(event) => {
                if (!isEdit && !methods.getFieldState("code").isDirty) {
                  methods.setValue("code", suggestRoleCode(event?.target?.value ?? ""), {
                    shouldValidate: false,
                  });
                }
              }}
            />

            {!isEdit && (
              <ControlledInput name="code" label="Stable Code" placeholder="e.g. STORAGE_MGR" />
            )}

            <ControlledInput name="description" label="Description" placeholder="Brief purpose" />
          </div>

          {/* Permission Scopes Section */}
          <div className="grid gap-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Label className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                  Module-Wise Permissions
                </Label>
                <p className="text-muted-foreground text-xs">
                  {selectedPermissions.length} of {allPermissions.length} permissions selected
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={handleSelectAllGlobal}
                >
                  <CheckCheckIcon className="mr-1 size-3.5" /> Select All
                </Button>
                {selectedPermissions.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:text-foreground h-7 text-xs"
                    onClick={handleClearAllGlobal}
                  >
                    <XIcon className="mr-1 size-3.5" /> Clear
                  </Button>
                )}
              </div>
            </div>

            {permissionsError && (
              <div className="border-destructive/30 bg-destructive/10 text-destructive flex items-center gap-2 rounded-lg border p-2.5 text-xs">
                <ShieldAlertIcon className="size-4 shrink-0" />
                <span>{permissionsError}</span>
              </div>
            )}

            {/* Search input + Action filter */}
            <div className="space-y-2">
              <div className="relative">
                <SearchIcon className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
                <Input
                  placeholder="Search modules, scopes, or actions (e.g. files, invite, delete)…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e?.target?.value ?? "")}
                  className="pr-8 pl-9 text-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear permission search"
                    onClick={() => setSearchQuery("")}
                    className="text-muted-foreground hover:text-foreground absolute top-2.5 right-2.5"
                  >
                    <XIcon className="size-4" />
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by action">
                {ACTION_FILTERS.map((item) => {
                  const active = actionFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setActionFilter(item.id)}
                      className={cn(
                        "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background border-border/80 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Module Cards */}
            <div className="grid max-h-[50vh] gap-4 overflow-y-auto pr-1">
              {filteredModules.length === 0 ? (
                <div className="border-border/80 text-muted-foreground rounded-lg border border-dashed p-8 text-center text-xs">
                  No matching permissions or modules found.
                </div>
              ) : (
                filteredModules.map((mod) => (
                  <ModulePermissionCard
                    key={mod?.id ?? mod?.key}
                    module={mod}
                    selectedPermissions={selectedPermissions}
                    baselinePermissions={isEdit ? (role?.permissions ?? []) : undefined}
                    onTogglePermission={togglePermission}
                    onToggleModulePermissions={toggleModulePermissions}
                  />
                ))
              )}
            </div>
          </div>

          <DialogFooter className="border-border/50 flex-col-reverse gap-2 border-t pt-3 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <SubmitButton
              pending={methods.formState.isSubmitting || isSubmitting}
              pendingText={isEdit ? "Saving Changes…" : "Creating Role…"}
              disabled={selectedPermissions.length === 0}
              className="w-full sm:w-auto"
            >
              {isEdit ? "Save Changes" : "Create Role"} ({selectedPermissions.length}{" "}
              {selectedPermissions.length === 1 ? "scope" : "scopes"})
            </SubmitButton>
          </DialogFooter>
        </FormWrapper>
      </DialogContent>
    </Dialog>
  );
}
