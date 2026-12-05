"use client";

import * as React from "react";
import { UserPlusIcon, XIcon } from "lucide-react";

import { Can } from "@/components/auth/can";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TENANT_PERMISSIONS } from "@/config/permissions";

import { useAssignEntity, useEntityAssignees, useUnassignEntity } from "../queries";

export interface MemberOption {
  id: string;
  label: string;
}

interface EntityAssignmentsControlProps {
  entityType: string;
  entityId: string;
  members: MemberOption[];
}

/** Renders the entity assignments control component. */
export function EntityAssignmentsControl({
  entityType,
  entityId,
  members,
}: EntityAssignmentsControlProps) {
  const { data: assignees = [], isLoading } = useEntityAssignees(entityType, entityId);
  const assign = useAssignEntity(entityType, entityId);
  const unassign = useUnassignEntity(entityType, entityId);
  const [selectedMemberId, setSelectedMemberId] = React.useState<string>("");

  const labelById = React.useMemo(() => new Map(members.map((m) => [m.id, m.label])), [members]);
  const assignedSet = React.useMemo(
    () => new Set(assignees.map((a) => a.assigneeMemberId)),
    [assignees],
  );
  const availableMembers = React.useMemo(
    () => members.filter((m) => !assignedSet.has(m.id)),
    [members, assignedSet],
  );

  const handleAssign = async () => {
    if (!selectedMemberId) return;
    await assign.mutateAsync(selectedMemberId);
    setSelectedMemberId("");
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {isLoading ? (
          <span className="text-muted-foreground text-xs">Loading assignees...</span>
        ) : assignees.length === 0 ? (
          <span className="text-muted-foreground text-xs">No active assignees.</span>
        ) : (
          assignees.map((a) => (
            <Badge key={a.id} variant="secondary" className="gap-1.5 pr-1">
              <span>{labelById.get(a.assigneeMemberId) ?? a.assigneeMemberId}</span>
              <Can do={TENANT_PERMISSIONS.HIERARCHY_UPDATE}>
                <button
                  type="button"
                  onClick={() => unassign.mutate(a.assigneeMemberId)}
                  disabled={unassign.isPending}
                  className="hover:text-destructive rounded-xs p-0.5"
                  aria-label="Remove assignee"
                >
                  <XIcon className="h-3 w-3" />
                </button>
              </Can>
            </Badge>
          ))
        )}
      </div>

      <Can do={TENANT_PERMISSIONS.HIERARCHY_UPDATE}>
        <div className="flex items-center gap-2">
          <Select value={selectedMemberId} onValueChange={setSelectedMemberId}>
            <SelectTrigger className="h-8 w-[220px] text-xs">
              <SelectValue placeholder="Assign member..." />
            </SelectTrigger>
            <SelectContent>
              {availableMembers.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleAssign}
            disabled={!selectedMemberId || assign.isPending}
          >
            <UserPlusIcon className="mr-1.5 h-3.5 w-3.5" />
            Assign
          </Button>
        </div>
      </Can>
    </div>
  );
}
