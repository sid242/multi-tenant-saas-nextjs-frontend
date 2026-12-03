"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getErrorMessage } from "@/lib/api/errors";

import {
  createDepartment,
  createShift,
  deleteDepartment,
  deleteShift,
  getMemberScopes,
  getTenantGeoAccess,
  listDepartments,
  listShifts,
  updateDepartment,
  updateMemberScopes,
  updateShift,
  updateTenantGeoAccess,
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
  departments: () => [...orgKeys.all, "departments"] as const,
  shifts: () => [...orgKeys.all, "shifts"] as const,
  memberScopes: (memberId: string) => [...orgKeys.all, "member-scopes", memberId] as const,
  geoAccess: () => [...orgKeys.all, "geo-access"] as const,
};

export function useDepartments() {
  return useQuery({
    queryKey: orgKeys.departments(),
    queryFn: ({ signal }) => listDepartments(signal),
  });
}

export function useCreateDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateDepartmentInput) => createDepartment(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: orgKeys.departments() });
      toast.success("Department created");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUpdateDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateDepartmentInput }) =>
      updateDepartment(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: orgKeys.departments() });
      toast.success("Department updated");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useDeleteDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteDepartment(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: orgKeys.departments() });
      toast.success("Department archived");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useShifts() {
  return useQuery({
    queryKey: orgKeys.shifts(),
    queryFn: ({ signal }) => listShifts(signal),
  });
}

export function useCreateShift() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateShiftInput) => createShift(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: orgKeys.shifts() });
      toast.success("Shift created");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUpdateShift() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateShiftInput }) => updateShift(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: orgKeys.shifts() });
      toast.success("Shift updated");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useDeleteShift() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteShift(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: orgKeys.shifts() });
      toast.success("Shift deleted");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useMemberScopes(memberId: string | null) {
  return useQuery({
    queryKey: orgKeys.memberScopes(memberId ?? ""),
    queryFn: ({ signal }) => getMemberScopes(memberId!, signal),
    enabled: Boolean(memberId),
  });
}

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

export function useTenantGeoAccess() {
  return useQuery({
    queryKey: orgKeys.geoAccess(),
    queryFn: ({ signal }) => getTenantGeoAccess(signal),
  });
}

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
