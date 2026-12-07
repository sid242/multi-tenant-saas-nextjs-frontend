"use client";

import { useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlusIcon, XIcon } from "lucide-react";
import { useForm } from "react-hook-form";

import { Can } from "@/components/auth/can";
import { ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TENANT_PERMISSIONS } from "@/config/permissions";

import { useAssignEntity, useEntityAssignees, useUnassignEntity } from "../queries";
import { assignMemberSchema, type AssignMemberValues } from "../schemas";

export interface MemberOption {
  id: string;
  label: string;
}

interface EntityAssignmentsControlProps {
  entityType: string;
  entityId: string;
  members: MemberOption[];
  canManage?: boolean;
}

/** Renders the entity assignments control component. */
export function EntityAssignmentsControl({
  entityType,
  entityId,
  members,
  canManage = true,
}: EntityAssignmentsControlProps) {
  const {
    data: assignees = [],
    isLoading,
    isError,
    refetch,
  } = useEntityAssignees(entityType, entityId);
  const assign = useAssignEntity(entityType, entityId);
  const unassign = useUnassignEntity(entityType, entityId);
  const form = useForm<AssignMemberValues>({
    resolver: zodResolver(assignMemberSchema),
    defaultValues: { memberId: "" },
  });

  const labelById = useMemo(() => new Map(members.map((m) => [m.id, m.label])), [members]);
  const assignedSet = useMemo(() => new Set(assignees.map((a) => a.assigneeMemberId)), [assignees]);
  const availableMembers = useMemo(
    () => members.filter((m) => !assignedSet.has(m.id)),
    [members, assignedSet],
  );

  const handleAssign = async (values: AssignMemberValues) => {
    await assign.mutateAsync(values.memberId);
    form.reset();
  };

  if (isError)
    return (
      <div role="alert" className="text-destructive space-y-2 text-sm">
        <p>Unable to load record assignees. Check your access to this record.</p>
        <Button variant="outline" onClick={() => void refetch()}>
          Retry
        </Button>
      </div>
    );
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
              {canManage && (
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
              )}
            </Badge>
          ))
        )}
      </div>

      {canManage && (
        <Can do={TENANT_PERMISSIONS.HIERARCHY_UPDATE}>
          <FormWrapper
            methods={form}
            onSubmit={handleAssign}
            className="flex flex-wrap items-end gap-2"
          >
            <ControlledSelect
              name="memberId"
              label="Assign member"
              returnPrimitiveValue
              options={availableMembers.map((member) => ({
                value: member.id,
                label: member.label,
              }))}
              placeholder="Select a member"
              containerClassName="min-w-55 flex-1"
            />
            <Button
              type="submit"
              size="sm"
              variant="outline"
              disabled={assign.isPending || form.formState.isSubmitting}
            >
              <UserPlusIcon className="mr-1.5 h-3.5 w-3.5" />
              Assign
            </Button>
          </FormWrapper>
        </Can>
      )}
    </div>
  );
}
