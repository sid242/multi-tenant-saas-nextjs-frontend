"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getErrorMessage } from "@/lib/api/errors";
import { useTenantUrl } from "@/lib/tenancy";

import {
  createDepartment,
  createShift,
  deleteDepartment,
  deleteShift,
  getMemberScopes,
  getOrgSummary,
  getTenantGeoAccess,
  listDepartmentPage,
  listDepartments,
  listShiftPage,
  listShifts,
  updateDepartment,
  updateMemberScopes,
  updateShift,
  updateTenantGeoAccess,
  type OrgListFilters,
} from "./api";
import type {
  CreateDepartmentInput,
  CreateShiftInput,
  UpdateDepartmentInput,
  UpdateMemberScopesInput,
  UpdateShiftInput,
} from "./schemas";
import type { GeoScopeItem } from "./types";

export const orgKeys = {
  all: ["org"] as const,
  summary: () => [...orgKeys.all, "summary"] as const,
  departments: () => [...orgKeys.all, "departments"] as const,
  shifts: () => [...orgKeys.all, "shifts"] as const,
  memberScopes: (memberId: string) => [...orgKeys.all, "member-scopes", memberId] as const,
  geoAccess: () => [...orgKeys.all, "geo-access"] as const,
};

export function useDepartmentPage(filters: OrgListFilters, options?: { enabled?: boolean }) {
  const slug = useTenantUrl()?.slug;
  return useQuery({
    queryKey: [...orgKeys.departments(), slug, filters],
    queryFn: ({ signal }) => listDepartmentPage(filters, signal),
    enabled: Boolean(slug) && (options?.enabled ?? true),
  });
}
export function useShiftPage(filters: OrgListFilters, options?: { enabled?: boolean }) {
  const slug = useTenantUrl()?.slug;
  return useQuery({
    queryKey: [...orgKeys.shifts(), slug, filters],
    queryFn: ({ signal }) => listShiftPage(filters, signal),
    enabled: Boolean(slug) && (options?.enabled ?? true),
  });
}

export function useOrgSummary() {
  const slug = useTenantUrl()?.slug;
  return useQuery({
    queryKey: [...orgKeys.summary(), slug],
    enabled: Boolean(slug),
    retry: false,
    queryFn: ({ signal }) => getOrgSummary(signal),
  });
}

/** React hook for departments. */
export function useDepartments(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: orgKeys.departments(),
    queryFn: ({ signal }) => listDepartments(signal),
    ...options,
  });
}

/** React hook for create department. */
export function useCreateDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateDepartmentInput) => createDepartment(input),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: orgKeys.departments() }),
        qc.invalidateQueries({ queryKey: orgKeys.summary() }),
      ]);
      toast.success("Department created");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

/** React hook for update department. */
export function useUpdateDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateDepartmentInput }) =>
      updateDepartment(id, input),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: orgKeys.departments() });
      toast.success("Department updated");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

/** React hook for delete department. */
export function useDeleteDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteDepartment(id),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: orgKeys.departments() }),
        qc.invalidateQueries({ queryKey: orgKeys.summary() }),
      ]);
      toast.success("Department archived");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

/** React hook for shifts. */
export function useShifts(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: orgKeys.shifts(),
    queryFn: ({ signal }) => listShifts(signal),
    ...options,
  });
}

/** React hook for create shift. */
export function useCreateShift() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateShiftInput) => createShift(input),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: orgKeys.shifts() }),
        qc.invalidateQueries({ queryKey: orgKeys.summary() }),
      ]);
      toast.success("Shift created");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

/** React hook for update shift. */
export function useUpdateShift() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateShiftInput }) => updateShift(id, input),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: orgKeys.shifts() });
      toast.success("Shift updated");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

/** React hook for delete shift. */
export function useDeleteShift() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteShift(id),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: orgKeys.shifts() }),
        qc.invalidateQueries({ queryKey: orgKeys.summary() }),
      ]);
      toast.success("Shift deleted");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

/**
 * React hook for member scopes.
 */
export function useMemberScopes(memberId: string | null) {
  return useQuery({
    queryKey: orgKeys.memberScopes(memberId ?? ""),
    queryFn: ({ signal }) => getMemberScopes(memberId!, signal),
    enabled: Boolean(memberId),
  });
}

/**
 * React hook for update member scopes.
 */
export function useUpdateMemberScopes(memberId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateMemberScopesInput) => updateMemberScopes(memberId, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: orgKeys.memberScopes(memberId) });
      toast.success("Member scopes updated");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

/** React hook for tenant geo access. */
export function useTenantGeoAccess(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: orgKeys.geoAccess(),
    queryFn: ({ signal }) => getTenantGeoAccess(signal),
    retry: false,
    ...options,
  });
}

/** React hook for update tenant geo access. */
export function useUpdateTenantGeoAccess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (items: GeoScopeItem[]) => updateTenantGeoAccess(items),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: orgKeys.geoAccess() });
      toast.success("Tenant geo access updated");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
