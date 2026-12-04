export interface EntityAssignmentRecord {
  id: string;
  tenantId: string;
  entityType: string;
  entityId: string;
  assigneeMemberId: string;
  assignedByMemberId: string | null;
  assignedAt: string;
  unassignedAt: string | null;
}

export interface AssignmentInput {
  entityType: string;
  entityId: string;
  assigneeMemberId: string;
}
