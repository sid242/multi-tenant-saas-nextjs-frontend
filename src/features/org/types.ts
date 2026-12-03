export interface Department {
  id: string;
  tenantId: string;
  parentId: string | null;
  name: string;
  code: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Shift {
  id: string;
  tenantId: string;
  name: string;
  startTime: string;
  endTime: string;
  timezone: string;
  createdAt: string;
  updatedAt: string;
}

export interface GeoScopeItem {
  geoLevel: number;
  geoEntityId: number;
  includeChildren: boolean;
}

export interface MemberScopes {
  memberId: string;
  primaryDepartmentId: string | null;
  shiftId: string | null;
  departmentIds: string[];
  shiftIds: string[];
  geoScopes: GeoScopeItem[];
}
