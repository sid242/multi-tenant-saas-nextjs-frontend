"use client";

import * as React from "react";
import { NetworkIcon, RefreshCwIcon } from "lucide-react";

import { Can } from "@/components/auth/can";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TENANT_PERMISSIONS } from "@/config/permissions";

import { useHierarchyTree, useRebuildHierarchy, useSetMemberManager } from "../queries";
import type { HierarchyNode } from "../types";

interface TreeItem {
  node: HierarchyNode;
  children: TreeItem[];
}

function buildTree(nodes: HierarchyNode[]): TreeItem[] {
  const byId = new Map<string, TreeItem>();
  for (const node of nodes) {
    byId.set(node.id, { node, children: [] });
  }
  const roots: TreeItem[] = [];
  for (const node of nodes) {
    const item = byId.get(node.id)!;
    if (node.managerMemberId && byId.has(node.managerMemberId)) {
      byId.get(node.managerMemberId)!.children.push(item);
    } else {
      roots.push(item);
    }
  }
  return roots;
}

function displayMemberName(node: HierarchyNode): string {
  if (node.displayName) return node.displayName;
  const full = `${node.firstName ?? ""} ${node.lastName ?? ""}`.trim();
  return full || node.email;
}

/** Renders the hierarchy tree view component. */
export function HierarchyTreeView() {
  const { data: nodes = [], isLoading } = useHierarchyTree();
  const setManager = useSetMemberManager();
  const rebuild = useRebuildHierarchy();

  const roots = React.useMemo(() => buildTree(nodes), [nodes]);

  const renderBranch = (item: TreeItem, depth = 0): React.ReactNode => {
    const { node } = item;
    return (
      <div key={node.id} className={depth > 0 ? "border-border/60 ml-6 border-l pl-4" : ""}>
        <div className="bg-card mb-2 flex flex-col justify-between gap-3 rounded-lg border p-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-medium">{displayMemberName(node)}</span>
              {node.jobTitle && <Badge variant="secondary">{node.jobTitle}</Badge>}
            </div>
            <p className="text-muted-foreground text-xs">{node.email}</p>
          </div>

          <Can do={TENANT_PERMISSIONS.HIERARCHY_UPDATE}>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-xs">Reports to:</span>
              <Select
                value={node.managerMemberId ?? "NONE"}
                onValueChange={(value) =>
                  setManager.mutate({
                    memberId: node.id,
                    managerMemberId: value === "NONE" ? null : value,
                  })
                }
                disabled={setManager.isPending}
              >
                <SelectTrigger className="h-8 w-[210px] text-xs">
                  <SelectValue placeholder="No manager (root)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">No manager (root)</SelectItem>
                  {nodes
                    .filter((candidate) => candidate.id !== node.id)
                    .map((candidate) => (
                      <SelectItem key={candidate.id} value={candidate.id}>
                        {displayMemberName(candidate)}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </Can>
        </div>
        {item.children.map((child) => renderBranch(child, depth + 1))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <NetworkIcon className="h-6 w-6" />
            Reporting Hierarchy
          </h1>
          <p className="text-muted-foreground text-sm">
            Manage reporting lines used by team-scoped PBAC policies and manager visibility.
          </p>
        </div>

        <Can do={TENANT_PERMISSIONS.HIERARCHY_UPDATE}>
          <Button
            variant="outline"
            size="sm"
            onClick={() => rebuild.mutate(true)}
            disabled={rebuild.isPending}
          >
            <RefreshCwIcon className="mr-2 h-4 w-4" />
            Rebuild Closure
          </Button>
        </Can>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Organization Chart</CardTitle>
          <CardDescription>
            {nodes.length} active member{nodes.length === 1 ? "" : "s"} in reporting structure.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading reporting hierarchy...</p>
          ) : roots.length === 0 ? (
            <p className="text-muted-foreground text-sm">No members found in this workspace.</p>
          ) : (
            <div className="space-y-2">{roots.map((root) => renderBranch(root, 0))}</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
