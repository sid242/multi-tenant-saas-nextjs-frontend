"use client";

import { Can } from "@/components/auth/can";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { EntityAssignmentsControl } from "@/features/assignments";
import { useHierarchyTree } from "@/features/hierarchy";

export function LeadAssignmentsPanel({
  leadId,
  canManage,
}: {
  leadId: string;
  canManage: boolean;
}) {
  return (
    <Can do={TENANT_PERMISSIONS.HIERARCHY_READ}>
      <Can do={TENANT_PERMISSIONS.LEADS_READ}>
        <LeadAssignmentsContent leadId={leadId} canManage={canManage} />
      </Can>
    </Can>
  );
}

function LeadAssignmentsContent({ leadId, canManage }: { leadId: string; canManage: boolean }) {
  const { data: members = [] } = useHierarchyTree();
  return (
    <Card className="border-border/80 shadow-xs">
      <CardHeader>
        <CardTitle className="text-base">Record assignees</CardTitle>
        <CardDescription>
          Assignees can gain access through assignment policies. Changing this list requires lead
          reassignment permission.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <EntityAssignmentsControl
          entityType="Lead"
          entityId={leadId}
          canManage={canManage}
          members={members
            .filter((member) => member.status === "ACTIVE")
            .map((member) => ({
              id: member.id,
              label:
                member.displayName ??
                (`${member.firstName} ${member.lastName}`.trim() || member.email),
            }))}
        />
      </CardContent>
    </Card>
  );
}
