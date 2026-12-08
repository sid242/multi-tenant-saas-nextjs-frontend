"use client";

import { z } from "zod";

import { api, http } from "@/lib/api/http";

import type {
  CreateDepartmentInput,
  CreateShiftInput,
  UpdateDepartmentInput,
  UpdateMemberScopesInput,
  UpdateShiftInput,
} from "./schemas";
import type { Department, GeoScopeItem, MemberScopes, Shift } from "./types";

export interface OrgListFilters {
  search?: string;
  page: number;
  limit: number;
}
const orgPageMeta = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
});
const departmentRecord = z.object({
  id: z.string(),
  tenantId: z.string(),
  parentId: z.string().nullable(),
  name: z.string(),
  code: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
});
const shiftRecord = z.object({
  id: z.string(),
  tenantId: z.string(),
  name: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  timezone: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export async function listDepartmentPage(filters: OrgListFilters, signal?: AbortSignal) {
  const response = await http.get<unknown>("/org/departments", { params: filters, signal });
  const envelope = z
    .object({ data: z.array(departmentRecord), meta: orgPageMeta })
    .parse(response.data);
  return { items: envelope.data, ...envelope.meta };
}
export async function listShiftPage(filters: OrgListFilters, signal?: AbortSignal) {
  const response = await http.get<unknown>("/org/shifts", { params: filters, signal });
  const envelope = z.object({ data: z.array(shiftRecord), meta: orgPageMeta }).parse(response.data);
  return { items: envelope.data, ...envelope.meta };
}

const orgCount = z.number().int().nonnegative().nullable();
const orgSummarySchema = z.object({
  departmentCount: orgCount,
  shiftCount: orgCount,
  unassignedMembers: orgCount,
  scopedPolicies: orgCount,
});

export async function getOrgSummary(signal?: AbortSignal) {
  return orgSummarySchema.parse(await api.get<unknown>("/org/summary", { signal }));
}

/**
 * Lists departments.
 */
export async function listDepartments(signal?: AbortSignal): Promise<Department[]> {
  const data = await api.get<Department[]>("/org/departments", { signal });
  return Array.isArray(data) ? data : [];
}

/**
 * Creates department.
 */
export async function createDepartment(input: CreateDepartmentInput): Promise<Department> {
  return api.post<Department>("/org/departments", input);
}

/**
 * Updates department.
 */
export async function updateDepartment(
  departmentId: string,
  input: UpdateDepartmentInput,
): Promise<Department> {
  return api.patch<Department>(`/org/departments/${departmentId}`, input);
}

/**
 * Deletes department.
 */
export async function deleteDepartment(departmentId: string): Promise<Department> {
  return api.delete<Department>(`/org/departments/${departmentId}`);
}

/**
 * Lists shifts.
 */
export async function listShifts(signal?: AbortSignal): Promise<Shift[]> {
  const data = await api.get<Shift[]>("/org/shifts", { signal });
  return Array.isArray(data) ? data : [];
}

/**
 * Creates shift.
 */
export async function createShift(input: CreateShiftInput): Promise<Shift> {
  return api.post<Shift>("/org/shifts", input);
}

/**
 * Updates shift.
 */
export async function updateShift(shiftId: string, input: UpdateShiftInput): Promise<Shift> {
  return api.patch<Shift>(`/org/shifts/${shiftId}`, input);
}

/**
 * Deletes shift.
 */
export async function deleteShift(shiftId: string): Promise<Shift> {
  return api.delete<Shift>(`/org/shifts/${shiftId}`);
}

/**
 * Retrieves member scopes.
 */
export async function getMemberScopes(
  memberId: string,
  signal?: AbortSignal,
): Promise<MemberScopes> {
  return api.get<MemberScopes>(`/org/members/${memberId}/scopes`, { signal });
}

/**
 * Updates member scopes.
 */
export async function updateMemberScopes(
  memberId: string,
  input: UpdateMemberScopesInput,
): Promise<MemberScopes> {
  return api.put<MemberScopes>(`/org/members/${memberId}/scopes`, input);
}

/**
 * Retrieves tenant geo access.
 */
export async function getTenantGeoAccess(signal?: AbortSignal): Promise<GeoScopeItem[]> {
  const data = await api.get<GeoScopeItem[]>("/org/geo-access", { signal });
  return Array.isArray(data) ? data : [];
}

/**
 * Updates tenant geo access.
 */
export async function updateTenantGeoAccess(items: GeoScopeItem[]): Promise<GeoScopeItem[]> {
  return api.put<GeoScopeItem[]>("/org/geo-access", { items });
}
