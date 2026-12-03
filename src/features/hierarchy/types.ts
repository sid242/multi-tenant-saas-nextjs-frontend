export interface HierarchyNode {
  id: string;
  userId: string;
  managerMemberId: string | null;
  primaryDepartmentId: string | null;
  shiftId: string | null;
  jobTitle: string | null;
  displayName: string | null;
  status: string;
  email: string;
  firstName: string;
  lastName: string;
}

export interface ReportingChainEntry {
  memberId: string;
  depth: number;
  displayName: string | null;
  jobTitle: string | null;
  email: string;
  firstName: string;
  lastName: string;
}
