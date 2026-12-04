"use client";

import { api } from "@/lib/api/http";

import type {
  CreateDepartmentInput,
  CreateShiftInput,
  UpdateDepartmentInput,
  UpdateMemberScopesInput,
  UpdateShiftInput,
} from "./schemas";
import type { Department, GeoScopeItem, MemberScopes, Shift } from "./types";

/**
 * Lists departments.
 * @param signal - Input parameter.
 */
export async function listDepartments(signal?: AbortSignal): Promise<Department[]> {
  const data = await api.get<Department[]>("/org/departments", { signal });
  return Array.isArray(data) ? data : [];
}

/**
 * Creates department.
 * @param input - Input parameter.
 */
export async function createDepartment(input: CreateDepartmentInput): Promise<Department> {
  return api.post<Department>("/org/departments", input);
}

/**
 * Updates department.
 * @param departmentId - Input parameter.
 * @param input - Input parameter.
 */
export async function updateDepartment(
  departmentId: string,
  input: UpdateDepartmentInput,
): Promise<Department> {
  return api.patch<Department>(`/org/departments/${departmentId}`, input);
}

/**
 * Deletes department.
 * @param departmentId - Input parameter.
 */
export async function deleteDepartment(departmentId: string): Promise<Department> {
  return api.delete<Department>(`/org/departments/${departmentId}`);
}

/**
 * Lists shifts.
 * @param signal - Input parameter.
 */
export async function listShifts(signal?: AbortSignal): Promise<Shift[]> {
  const data = await api.get<Shift[]>("/org/shifts", { signal });
  return Array.isArray(data) ? data : [];
}

/**
 * Creates shift.
 * @param input - Input parameter.
 */
export async function createShift(input: CreateShiftInput): Promise<Shift> {
  return api.post<Shift>("/org/shifts", input);
}

/**
 * Updates shift.
 * @param shiftId - Input parameter.
 * @param input - Input parameter.
 */
export async function updateShift(shiftId: string, input: UpdateShiftInput): Promise<Shift> {
  return api.patch<Shift>(`/org/shifts/${shiftId}`, input);
}

/**
 * Deletes shift.
 * @param shiftId - Input parameter.
 */
export async function deleteShift(shiftId: string): Promise<Shift> {
  return api.delete<Shift>(`/org/shifts/${shiftId}`);
}

/**
 * Retrieves member scopes.
 * @param memberId - Input parameter.
 * @param signal - Input parameter.
 */
export async function getMemberScopes(
  memberId: string,
  signal?: AbortSignal,
): Promise<MemberScopes> {
  return api.get<MemberScopes>(`/org/members/${memberId}/scopes`, { signal });
}

/**
 * Updates member scopes.
 * @param memberId - Input parameter.
 * @param input - Input parameter.
 */
export async function updateMemberScopes(
  memberId: string,
  input: UpdateMemberScopesInput,
): Promise<MemberScopes> {
  return api.put<MemberScopes>(`/org/members/${memberId}/scopes`, input);
}

/**
 * Retrieves tenant geo access.
 * @param signal - Input parameter.
 */
export async function getTenantGeoAccess(signal?: AbortSignal): Promise<GeoScopeItem[]> {
  const data = await api.get<GeoScopeItem[]>("/org/geo-access", { signal });
  return Array.isArray(data) ? data : [];
}

/**
 * Updates tenant geo access.
 * @param items - Input parameter.
 */
export async function updateTenantGeoAccess(items: GeoScopeItem[]): Promise<GeoScopeItem[]> {
  return api.put<GeoScopeItem[]>("/org/geo-access", { items });
}
