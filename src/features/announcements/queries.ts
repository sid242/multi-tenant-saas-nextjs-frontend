"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import * as api from "./api";
import type { Announcement } from "./types";

export const announcementKeys = {
  all: ["announcements"] as const,
  active: (tenantId?: string, plan?: string, rolesKey?: string) =>
    [...announcementKeys.all, "active", tenantId, plan, rolesKey] as const,
  changelog: (page: number, limit: number) =>
    [...announcementKeys.all, "changelog", page, limit] as const,
};

/**
 * React hook for active announcements.
 */
export function useActiveAnnouncements(tenantId?: string, plan?: string, roles?: string[]) {
  const rolesKey = roles?.join(",");
  return useQuery({
    queryKey: announcementKeys.active(tenantId, plan, rolesKey),
    queryFn: () => api.getActiveAnnouncements(tenantId, plan, roles),
    staleTime: 60 * 1000,
  });
}

/**
 * React hook for dismiss announcement.
 */
export function useDismissAnnouncement(tenantId?: string, plan?: string, roles?: string[]) {
  const queryClient = useQueryClient();
  const rolesKey = roles?.join(",");

  return useMutation({
    mutationFn: (announcementId: string) => api.dismissAnnouncement(announcementId),
    onSuccess: (_, announcementId) => {
      queryClient.setQueryData<Announcement[]>(
        announcementKeys.active(tenantId, plan, rolesKey),
        (old) => {
          if (!Array.isArray(old)) return [];
          return old.filter((item) => item.id !== announcementId);
        },
      );
    },
  });
}

/**
 * React hook for changelog.
 */
export function useChangelog(page = 1, limit = 20) {
  return useQuery({
    queryKey: announcementKeys.changelog(page, limit),
    queryFn: () => api.listChangelog(page, limit),
    staleTime: 5 * 60 * 1000,
  });
}
