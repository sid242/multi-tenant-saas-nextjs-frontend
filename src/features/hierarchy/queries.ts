"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getErrorMessage } from "@/lib/api/errors";

import { getHierarchyTree, getReportingChain, rebuildHierarchy, setMemberManager } from "./api";

export const hierarchyKeys = {
  all: ["hierarchy"] as const,
  tree: () => [...hierarchyKeys.all, "tree"] as const,
  chain: (memberId: string) => [...hierarchyKeys.all, "chain", memberId] as const,
};

/** React hook for hierarchy tree. */
export function useHierarchyTree() {
  return useQuery({
    queryKey: hierarchyKeys.tree(),
    queryFn: ({ signal }) => getHierarchyTree(signal),
  });
}

/**
 * React hook for reporting chain.
 * @param memberId - Input parameter.
 */
export function useReportingChain(memberId: string | null) {
  return useQuery({
    queryKey: hierarchyKeys.chain(memberId ?? ""),
    queryFn: ({ signal }) => getReportingChain(memberId!, signal),
    enabled: Boolean(memberId),
  });
}

/** React hook for set member manager. */
export function useSetMemberManager() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      memberId,
      managerMemberId,
    }: {
      memberId: string;
      managerMemberId: string | null;
    }) => setMemberManager(memberId, managerMemberId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: hierarchyKeys.all });
      toast.success("Reporting manager updated");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

/** React hook for rebuild hierarchy. */
export function useRebuildHierarchy() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sync: boolean) => rebuildHierarchy(sync),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: hierarchyKeys.all });
      toast.success("Reporting hierarchy rebuilt");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
