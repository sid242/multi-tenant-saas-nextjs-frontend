"use client";

import { useState } from "react";
import {
  Building2Icon,
  CheckIcon,
  FileTextIcon,
  FolderIcon,
  LayersIcon,
  ShieldIcon,
  UsersIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { AppModule } from "../schemas";
import { ActionBadge } from "./role-card";

/**
 * Retrieves module icon.
 */
export function getModuleIcon(key: string) {
  switch (key?.toLowerCase()) {
    case "files":
      return <FolderIcon className="text-info size-4" />;
    case "tenants":
      return <Building2Icon className="text-primary size-4" />;
    case "members":
      return <UsersIcon className="text-success size-4" />;
    case "rbac":
      return <ShieldIcon className="text-warning size-4" />;
    case "audit":
      return <FileTextIcon className="text-primary size-4" />;
    default:
      return <LayersIcon className="text-primary size-4" />;
  }
}

interface ModulePermissionCardProps {
  module: AppModule;
  selectedPermissions: string[];
  baselinePermissions?: string[];
  onTogglePermission: (permissionKey: string) => void;
  onToggleModulePermissions: (moduleKeys: string[]) => void;
}

/** Renders the module permission card component. */
export function ModulePermissionCard({
  module,
  selectedPermissions,
  baselinePermissions,
  onTogglePermission,
  onToggleModulePermissions,
}: ModulePermissionCardProps) {
  const [search, setSearch] = useState("");
  const modPerms = module?.permissions ?? [];
  const term = search.trim().toLowerCase();
  const visiblePermissions = modPerms.filter((permission) =>
    [permission.name, permission.key, permission.description].some((value) =>
      value?.toLowerCase().includes(term),
    ),
  );
  const modKeys = modPerms?.map((p) => p.key) ?? [];
  const selectedInModCount = modKeys.filter((k) => selectedPermissions.includes(k)).length;
  const isAllModSelected = modKeys.length > 0 && selectedInModCount === modKeys.length;

  return (
    <div className="border-border/70 bg-card/60 hover:border-border rounded-xl border p-3.5 shadow-xs transition-all">
      {/* Module Header */}
      <div className="border-border/50 mb-3 flex flex-col gap-2 border-b pb-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="bg-muted/60 flex size-7 items-center justify-center rounded-md">
            {getModuleIcon(module?.key)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-foreground text-xs font-bold">{module?.name}</span>
              <Badge
                variant={selectedInModCount > 0 ? "default" : "outline"}
                className="h-4 px-1.5 text-xs font-semibold"
              >
                {selectedInModCount}/{modKeys.length}
              </Badge>
            </div>
            {module?.description && (
              <p className="text-muted-foreground line-clamp-1 text-xs">{module?.description}</p>
            )}
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground h-6 px-2 text-xs font-medium"
          onClick={() => onToggleModulePermissions(modKeys)}
        >
          {isAllModSelected ? "Deselect Module" : "Select All in Module"}
        </Button>
      </div>

      {modPerms.length > 4 && (
        <Input
          type="search"
          className="mb-3"
          value={search}
          onChange={(event) => setSearch(event?.target?.value ?? "")}
          aria-label={`Filter permissions in ${module.name}`}
          placeholder="Filter permissions"
        />
      )}
      {visiblePermissions.length === 0 && (
        <p className="text-muted-foreground text-sm">No matching permissions.</p>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        {visiblePermissions.map((p) => {
          const isChecked = selectedPermissions.includes(p.key);
          return (
            <button
              key={p.key}
              type="button"
              role="checkbox"
              aria-checked={isChecked}
              aria-label={`${p.name} (${p.key})`}
              onClick={() => onTogglePermission(p.key)}
              className={cn(
                "group focus-visible:ring-ring flex cursor-pointer items-start justify-between gap-2.5 rounded-lg border p-2.5 text-left transition-colors outline-none select-none focus-visible:ring-2",
                isChecked
                  ? "border-primary/50 bg-primary/[0.04] dark:bg-primary/[0.08] shadow-xs"
                  : "border-border/50 bg-background/50 hover:border-border hover:bg-accent/40",
              )}
            >
              <span className="grid flex-1 gap-1 leading-tight">
                <span className="flex items-center justify-between gap-1">
                  <span className="text-foreground text-xs font-medium">{p?.name}</span>
                  {baselinePermissions && baselinePermissions.includes(p.key) !== isChecked && (
                    <Badge variant={isChecked ? "success" : "warning"}>
                      {isChecked ? "Added" : "Removed"}
                    </Badge>
                  )}
                  <ActionBadge action={p?.action} permKey={p?.key} />
                </span>

                {p?.description && (
                  <span className="text-muted-foreground line-clamp-1 text-xs">
                    {p?.description}
                  </span>
                )}

                <span className="text-muted-foreground/70 font-mono text-xs">{p?.key}</span>
              </span>

              {/* Tactile Checkbox element inspired by UIverse */}
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-md border transition-all duration-150",
                  isChecked
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-muted-foreground/30 bg-background/80 group-hover:border-primary/40",
                )}
              >
                {isChecked && <CheckIcon className="size-3 stroke-[2.5]" />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
