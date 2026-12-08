import { queryOptions } from "@tanstack/react-query";

import type { Announcement, ChangelogEntry } from "@/features/announcements/types";
import { api } from "@/lib/api/http";

export type AdminAnnouncement = Announcement;

export interface ChangelogResponse {
  items: ChangelogEntry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const announcementsAdminKeys = {
  all: ["announcements-admin"] as const,
  list: () => ["announcements-admin", "list"] as const,
  changelog: (page = 1) => ["announcements-admin", "changelog", page] as const,
};

export const adminAnnouncementsQueryOptions = () =>
  queryOptions({
    queryKey: announcementsAdminKeys.list(),
    queryFn: ({ signal }) =>
      api.get<AdminAnnouncement[]>("/announcements/platform", { signal }),
    staleTime: 30_000,
  });

export const adminChangelogQueryOptions = (page = 1) =>
  queryOptions({
    queryKey: announcementsAdminKeys.changelog(page),
    queryFn: ({ signal }) =>
      api.get<ChangelogResponse>(`/announcements/changelog?page=${page}&limit=20`, { signal }),
    staleTime: 30_000,
  });
