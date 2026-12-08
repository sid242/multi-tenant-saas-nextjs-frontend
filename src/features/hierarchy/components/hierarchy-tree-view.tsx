"use client";

import { useMemo, useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDownIcon, NetworkIcon, RefreshCwIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Can } from "@/components/auth/can";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { StatusBadge } from "@/components/molecules/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { cn } from "@/lib/utils";

import { useHierarchyTree, useRebuildHierarchy, useSetMemberManager } from "../queries";
import type { HierarchyNode } from "../types";

interface TreeItem {
  node: HierarchyNode;
  children: TreeItem[];
}

function buildTree(nodes: HierarchyNode[]): TreeItem[] {
  const byId = new Map<string, TreeItem>(nodes.map((node) => [node.id, { node, children: [] }]));
  const roots: TreeItem[] = [];
  for (const item of byId.values()) {
    const managerId = item.node.managerMemberId;
    const manager = managerId ? byId.get(managerId) : undefined;
    if (manager && manager !== item) manager.children.push(item);
    else roots.push(item);
  }
  return roots;
}

function displayMemberName(node: HierarchyNode): string {
  if (node.displayName) return node.displayName;
  const full = [node.firstName, node.lastName].filter(Boolean).join(" ");
  return full || node.email;
}

function matchesSearch(node: HierarchyNode, term: string) {
  return [displayMemberName(node), node.email, node.jobTitle].some((value) =>
    value?.toLowerCase().includes(term),
  );
}

function matchingBranches(items: TreeItem[], term: string): TreeItem[] {
  return items.flatMap((item) => {
    const children = matchingBranches(item.children, term);
    return matchesSearch(item.node, term) || children.length ? [{ ...item, children }] : [];
  });
}

const managerSchema = z.object({ managerId: z.string().min(1) });

function ManagerForm({
  node,
  members,
  pending,
  onSave,
}: {
  node: HierarchyNode;
  members: HierarchyNode[];
  pending: boolean;
  onSave: (memberId: string, managerMemberId: string | null) => Promise<unknown>;
}) {
  const methods = useForm<z.infer<typeof managerSchema>>({
    resolver: zodResolver(managerSchema),
    defaultValues: { managerId: node.managerMemberId ?? "NONE" },
  });

  return (
    <FormWrapper
      methods={methods}
      className="flex flex-wrap items-end gap-2 space-y-0"
      onSubmit={async ({ managerId }) => {
        try {
          await onSave(node.id, managerId === "NONE" ? null : managerId);
          methods.reset({ managerId });
        } catch {
          // The mutation displays the error. Keep the choice available to retry.
        }
      }}
    >
      <ControlledSelect
        name="managerId"
        label={"Reports to · " + displayMemberName(node)}
        returnPrimitiveValue
        isClearable={false}
        disabled={pending}
        containerClassName="w-full sm:w-52"
        options={[
          { value: "NONE", label: "No manager" },
          ...members
            .filter((member) => member.id !== node.id)
            .map((member) => ({ value: member.id, label: displayMemberName(member) })),
        ]}
      />
      <Button
        type="submit"
        variant="outline"
        disabled={pending || !methods.formState.isDirty || methods.formState.isSubmitting}
      >
        Save
      </Button>
    </FormWrapper>
  );
}

export function HierarchyTreeView() {
  const { data: nodes = [], isLoading, isError, refetch } = useHierarchyTree();
  const setManager = useSetMemberManager();
  const rebuild = useRebuildHierarchy();
  const [view, setView] = useState<{ search: string; collapsed: string[] }>({
    search: "",
    collapsed: [],
  });
  const roots = useMemo(() => buildTree(nodes), [nodes]);
  const reportCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const node of nodes) {
      const id = node.managerMemberId;
      if (id && id !== node.id) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return counts;
  }, [nodes]);

  const term = view.search.trim().toLowerCase();

  function renderBranch({ node, children }: TreeItem): ReactNode {
    const directReports = reportCounts.get(node.id) ?? 0;
    const open = Boolean(term) || !view.collapsed.includes(node.id);
    const name = displayMemberName(node);

    return (
      <li key={node.id} className="min-w-0 space-y-2">
        <div
          className={cn(
            "bg-card border-border/80 flex flex-col justify-between gap-3 rounded-xl border p-3 md:flex-row md:items-center",
            term && matchesSearch(node, term) && "ring-ring ring-1",
          )}
        >
          <div className="flex min-w-0 items-start gap-2">
            {!term && directReports > 0 && (
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={(open ? "Collapse " : "Expand ") + name}
                aria-expanded={open}
                onClick={() =>
                  setView((previous) => ({
                    ...previous,
                    collapsed: open
                      ? [...previous.collapsed, node.id]
                      : previous.collapsed.filter((id) => id !== node.id),
                  }))
                }
              >
                <ChevronDownIcon
                  aria-hidden="true"
                  className={cn("size-4", !open && "-rotate-90")}
                />
              </Button>
            )}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium wrap-anywhere">{name}</span>
                {node.jobTitle && <Badge variant="neutral">{node.jobTitle}</Badge>}
                {directReports > 0 && (
                  <StatusBadge
                    tone="info"
                    label={
                      directReports + (directReports === 1 ? " direct report" : " direct reports")
                    }
                  />
                )}
              </div>
              <p className="text-muted-foreground text-xs wrap-anywhere">{node.email}</p>
            </div>
          </div>
          <Can do={TENANT_PERMISSIONS.HIERARCHY_UPDATE}>
            <ManagerForm
              key={node.managerMemberId ?? "NONE"}
              node={node}
              members={nodes}
              pending={setManager.isPending}
              onSave={(memberId, managerMemberId) =>
                setManager.mutateAsync({ memberId, managerMemberId })
              }
            />
          </Can>
        </div>
        {open && children.length > 0 && (
          <ul className="border-border/80 ml-2 space-y-2 border-l pl-2 sm:ml-4 sm:pl-3">
            {children.map(renderBranch)}
          </ul>
        )}
      </li>
    );
  }

  const branches = term ? matchingBranches(roots, term) : roots;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <NetworkIcon aria-hidden="true" className="size-6" /> Reporting Hierarchy
          </h1>
          <p className="text-muted-foreground text-sm">
            Manage reporting lines used by team-scoped PBAC policies.
          </p>
        </div>
        <Can do={TENANT_PERMISSIONS.HIERARCHY_UPDATE}>
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={rebuild.isPending}
            onClick={() => rebuild.mutate(true)}
          >
            {!rebuild.isPending && <RefreshCwIcon aria-hidden="true" />} Rebuild Closure
          </Button>
        </Can>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Organization Chart</CardTitle>
          <CardDescription>
            {nodes.length} active members in the reporting structure.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            type="search"
            aria-label="Search reporting hierarchy"
            placeholder="Search by name, email, or job title"
            className="max-w-sm"
            value={view.search}
            onChange={(event) =>
              setView((previous) => ({ ...previous, search: event?.target?.value ?? "" }))
            }
          />
          {isLoading ? (
            <div role="status" className="space-y-2">
              <span className="sr-only">Loading reporting hierarchy</span>
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : isError ? (
            <ErrorState
              message="Could not load the reporting hierarchy."
              onRetry={() => void refetch()}
            />
          ) : branches.length === 0 ? (
            <EmptyState title={term ? "No matching members" : "No reporting lines found"} />
          ) : (
            <ul className="space-y-2">{branches.map(renderBranch)}</ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
