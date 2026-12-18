import type { Policy } from "@/features/access/policies";

export type GroupScope = "PLATFORM" | "TENANT";
export type GroupStatus = "ACTIVE" | "ARCHIVED";

export interface UserGroup {
  canUpdate?: boolean;
  canDelete?: boolean;
  canManageMembers?: boolean;
  canAssignRoles?: boolean;
  canAssignPolicies?: boolean;
  departmentId?: string | null;
  shiftId?: string | null;
  id: string;
  name: string;
  slug: string;
  description: string | null;
  scope: GroupScope;
  tenantId: string | null;
  status: GroupStatus;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string | null;
}

export interface TenantGroupMember {
  id: string;
  userId: string;
  name: string;
  email: string;
  status: string;
  joinedGroupAt: string;
}

export interface PlatformGroupMember {
  id: string;
  staffId: string;
  displayName: string;
  email: string;
  status: string;
  roleId: string;
  joinedGroupAt: string;
}

export interface GroupFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: "ACTIVE" | "ARCHIVED" | "ALL";
  sortBy?: "createdAt" | "name";
  sortOrder?: "asc" | "desc";
}

export interface GroupSummary {
  totalGroups: number;
  activeGroups: number;
  archivedGroups: number;
  totalMembers: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  summary?: GroupSummary;
}

export interface GroupRole {
  id: string;
  tenantId: string | null;
  code: string | null;
  name: string;
  description: string | null;
  scope: string;
  isActive: boolean;
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
  permissions: string[];
}

export interface GroupContributedPermissions {
  groupId: string;
  groupName: string;
  permissions: string[];
}

export interface InheritedRolePolicy {
  policy: Policy;
  roleId: string;
  roleName: string;
  roleCode: string | null;
}

export interface GroupPoliciesResult {
  directPolicies: Policy[];
  inheritedRolePolicies: InheritedRolePolicy[];
}
