export type LeadStatus = "new" | "contacted" | "qualified" | "proposal" | "won" | "lost";

export interface Lead {
  canUpdate?: boolean;
  canDelete?: boolean;
  canReassign?: boolean;
  canSetConfidential?: boolean;
  departmentScopeId?: string | null;
  shiftId?: string | null;
  stateGeoId?: number | null;
  districtGeoId?: number | null;
  localityGeoId?: number | null;
  currency?: string | null;
  version?: number | null;
  createdByMemberId?: string | null;
  updatedByMemberId?: string | null;
  id: string;
  tenantId: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  status: LeadStatus;
  value: number; // in cents / minor currency units
  valueMinor?: number;
  departmentId: string | null;
  regionId: string | null;
  assignedMemberId: string | null;
  isConfidential: boolean;
  notes: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLeadInput {
  departmentScopeId?: string | null;
  shiftId?: string | null;
  stateGeoId?: number | null;
  districtGeoId?: number | null;
  localityGeoId?: number | null;
  currency?: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  status?: LeadStatus;
  value?: number;
  valueMinor?: number;
  departmentId?: string;
  regionId?: string;
  assignedMemberId?: string;
  isConfidential?: boolean;
  notes?: string;
}

export interface UpdateLeadInput {
  departmentScopeId?: string | null;
  shiftId?: string | null;
  stateGeoId?: number | null;
  districtGeoId?: number | null;
  localityGeoId?: number | null;
  currency?: string;
  expectedVersion?: number;
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  status?: LeadStatus;
  value?: number;
  valueMinor?: number;
  departmentId?: string;
  regionId?: string;
  assignedMemberId?: string | null;
  isConfidential?: boolean;
  notes?: string;
}

export interface ListLeadsFilter {
  sortBy?: "createdAt" | "updatedAt" | "name" | "value";
  sortOrder?: "asc" | "desc";
  status?: LeadStatus;
  departmentId?: string;
  regionId?: string;
  assignedMemberId?: string;
  search?: string;
  page?: number;
  limit?: number;
}
