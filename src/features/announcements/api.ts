import { api } from "@/lib/api/http";

import type { Announcement, ChangelogEntry } from "./types";

/**
 * Retrieves active announcements.
 */
export const getActiveAnnouncements = (tenantId?: string, plan?: string, roles?: string[]) => {
  const params = new URLSearchParams();
  if (tenantId) params.set("tenantId", tenantId);
  if (plan) params.set("plan", plan);
  if (roles?.length) params.set("roles", roles.join(","));
  const qs = params.toString();
  return api.get<Announcement[]>(`/announcements/active${qs ? `?${qs}` : ""}`);
};

/**
 * Handles dismiss announcement.
 */
export const dismissAnnouncement = (announcementId: string) =>
  api.post<{ success: boolean }>(`/announcements/${announcementId}/dismiss`);

/**
 * Lists changelog.
 */
export const listChangelog = (page = 1, limit = 20) =>
  api.get<{
    items: ChangelogEntry[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }>(`/announcements/changelog?page=${page}&limit=${limit}`);
