"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Edit2Icon,
  Link2Icon,
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  Trash2Icon,
} from "lucide-react";

import { useConfirmation } from "@/components/molecules/confirmation";
import { EmptyState } from "@/components/molecules/empty-state";
import { DataTable } from "@/components/organisms/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useCan, usePermission } from "@/lib/auth/capabilities";
import { useDebouncedValue } from "@/lib/hooks";

import { useDeletePolicy, usePolicies } from "../queries";
import type { Policy } from "../types";
import { AttachRoleDialog } from "./attach-role-dialog";
import { PolicyTemplateCards } from "./policy-template-cards";

/** Renders the policies table component. */
export function PoliciesTable() {
  const canCreatePolicy = useCan("policies", "create");
  const canManagePolicy = usePermission(TENANT_PERMISSIONS.POLICIES_UPDATE);
  const { confirm, confirmationDialog } = useConfirmation();

  const params = useParams<{ tenantSlug: string }>();
  const tenantSlug = params?.tenantSlug ?? "";
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 200);
  const [attachOpen, setAttachOpen] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null);

  const { data, isLoading } = usePolicies({ search: debouncedSearch || undefined });
  const deleteMutation = useDeletePolicy();

  const policies = data?.items ?? [];

  const handleAttach = (policy: Policy) => {
    setSelectedPolicy(policy);
    setAttachOpen(true);
  };

  const handleDelete = async (policy: Policy) => {
    if (await confirm(`Are you sure you want to delete policy "${policy.name}"?`)) {
      await deleteMutation.mutateAsync(policy.id);
    }
  };

  return (
    <>
      {confirmationDialog}
      <div className="space-y-4">
        {canCreatePolicy && canManagePolicy && <PolicyTemplateCards />}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative max-w-sm flex-1">
            <SearchIcon className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
            <Input
              placeholder="Search policies..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
          {canCreatePolicy && canManagePolicy ? (
            <Button asChild className="gap-2">
              <Link href={`/w/${tenantSlug}/policies/new`}>
                <PlusIcon className="h-4 w-4" />
                Create Policy
              </Link>
            </Button>
          ) : null}
        </div>

        <div className="bg-card rounded-md border">
          <DataTable
            label="policies table"
            rows={policies ?? []}
            getRowId={(policy) => String(policy.id)}
            loading={isLoading}
            emptyState={
              <EmptyState
                title="No records to display"
                description={
                  <>
                    No access policies defined yet. Click &quot;Create Policy&quot; to configure
                    your first rule.
                  </>
                }
              />
            }
            columns={[
              {
                id: "field-0",
                heading: <>Policy Name</>,
                cell: (policy) => {
                  return (
                    <>
                      <div className="font-medium">{policy.name}</div>
                      {policy.description && (
                        <div className="text-muted-foreground line-clamp-1 text-xs">
                          {policy.description}
                        </div>
                      )}
                    </>
                  );
                },
              },
              {
                id: "field-1",
                heading: <>Effect</>,
                cell: (policy) => {
                  return (
                    <>
                      {policy.effect === "allow" ? (
                        <Badge
                          variant="outline"
                          className="border-success/30 bg-success/10 text-success gap-1"
                        >
                          <ShieldCheckIcon className="h-3 w-3" />
                          Allow
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="text-destructive border-destructive/30 bg-destructive/10 gap-1"
                        >
                          <ShieldAlertIcon className="h-3 w-3" />
                          Deny
                        </Badge>
                      )}
                    </>
                  );
                },
              },
              {
                id: "field-2",
                heading: <>Resource</>,
                className: "font-mono text-xs",
                cell: (policy) => {
                  return <>{policy.resource}</>;
                },
              },
              {
                id: "field-3",
                heading: <>Action</>,
                className: "font-mono text-xs",
                cell: (policy) => {
                  return <>{policy.action}</>;
                },
              },
              {
                id: "field-4",
                heading: <>Priority</>,
                cell: (policy) => {
                  return (
                    <>
                      <Badge variant="secondary" className="font-mono text-xs">
                        {policy.priority}
                      </Badge>
                    </>
                  );
                },
              },
              {
                id: "field-5",
                heading: <>Status</>,
                cell: (policy) => {
                  return (
                    <>
                      <Badge variant={policy.isActive ? "default" : "outline"} className="text-xs">
                        {policy.isActive ? "Active" : "Disabled"}
                      </Badge>
                    </>
                  );
                },
              },
              {
                id: "field-6",
                heading: <>Actions</>,
                className: "w-20",
                cell: (policy) => {
                  return (
                    <>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontalIcon className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => handleAttach(policy)}
                            className="cursor-pointer gap-2"
                          >
                            <Link2Icon className="h-4 w-4" />
                            Attach to Role
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link
                              href={`/w/${tenantSlug}/policies/${policy.id}/edit`}
                              className="flex cursor-pointer items-center gap-2"
                            >
                              <Edit2Icon className="h-4 w-4" />
                              Edit Policy
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleDelete(policy)}
                            className="text-destructive focus:text-destructive cursor-pointer gap-2"
                          >
                            <Trash2Icon className="h-4 w-4" />
                            Delete Policy
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </>
                  );
                },
              },
            ]}
          />
        </div>

        <AttachRoleDialog open={attachOpen} onOpenChange={setAttachOpen} policy={selectedPolicy} />
      </div>
    </>
  );
}
