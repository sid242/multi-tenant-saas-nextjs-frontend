"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Edit2Icon,
  EyeIcon,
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
import { PLATFORM_ROUTES } from "@/config/routes";
import type { Policy } from "@/features/access/policies";

import { useDeletePlatformPolicy, usePlatformPolicies } from "../queries";
import { AttachPlatformRoleDialog } from "./attach-platform-role-dialog";

/** Renders the platform policies table component. */
export function PlatformPoliciesTable() {
  const { confirm, confirmationDialog } = useConfirmation();

  const [search, setSearch] = useState("");
  const [attachOpen, setAttachOpen] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null);

  const { data, isLoading } = usePlatformPolicies({ search: search || undefined });
  const deleteMutation = useDeletePlatformPolicy();

  const policies = data?.items ?? [];

  const handleAttach = (policy: Policy) => {
    setSelectedPolicy(policy);
    setAttachOpen(true);
  };

  const handleDelete = async (policy: Policy) => {
    if (await confirm(`Are you sure you want to delete platform policy "${policy.name}"?`)) {
      await deleteMutation.mutateAsync(policy.id);
    }
  };

  return (
    <>
      {confirmationDialog}
      <div className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative max-w-sm flex-1">
            <SearchIcon className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
            <Input
              placeholder="Search platform policies..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
          <Button
            asChild
            className="from-primary to-primary text-primary-foreground hover:from-primary hover:to-primary gap-2 bg-gradient-to-r"
          >
            <Link href={PLATFORM_ROUTES.POLICY_NEW}>
              <PlusIcon className="h-4 w-4" />
              Create Platform Policy
            </Link>
          </Button>
        </div>

        <div className="bg-card border-border/80 overflow-hidden rounded-xl border shadow-xs">
          <DataTable
            label="platform policies table"
            rows={policies ?? []}
            getRowId={(policy) => String(policy.id)}
            loading={isLoading}
            emptyState={
              <EmptyState
                title="No records to display"
                description={
                  <>
                    No platform access policies defined yet. Click &quot;Create Platform
                    Policy&quot; to author fine-grained operator rules.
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
                      <div>
                        <span className="text-sm font-semibold">{policy.name}</span>
                        {policy.description && (
                          <p className="text-muted-foreground line-clamp-1 text-xs">
                            {policy.description}
                          </p>
                        )}
                      </div>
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
                      <Badge
                        variant={policy.effect === "allow" ? "default" : "destructive"}
                        className="gap-1 font-mono text-xs uppercase"
                      >
                        {policy.effect === "allow" ? (
                          <ShieldCheckIcon className="h-3 w-3" />
                        ) : (
                          <ShieldAlertIcon className="h-3 w-3" />
                        )}
                        {policy.effect}
                      </Badge>
                    </>
                  );
                },
              },
              {
                id: "field-2",
                heading: <>Resource</>,
                className: "text-muted-foreground font-mono text-xs",
                cell: (policy) => {
                  return <>{policy.resource}</>;
                },
              },
              {
                id: "field-3",
                heading: <>Action</>,
                className: "text-muted-foreground font-mono text-xs",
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
                          <DropdownMenuItem asChild>
                            <Link
                              href={PLATFORM_ROUTES.POLICY_DETAIL(policy.id)}
                              className="flex cursor-pointer items-center gap-2"
                            >
                              <EyeIcon className="h-4 w-4" />
                              View Details
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleAttach(policy)}
                            className="cursor-pointer gap-2"
                          >
                            <Link2Icon className="h-4 w-4" />
                            Attach to Platform Role
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link
                              href={`/platform/policies/${policy.id}/edit`}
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

        <AttachPlatformRoleDialog
          open={attachOpen}
          onOpenChange={setAttachOpen}
          policy={selectedPolicy}
        />
      </div>
    </>
  );
}
