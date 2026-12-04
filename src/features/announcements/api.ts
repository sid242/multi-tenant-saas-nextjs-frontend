import { api } from "@/lib/api/http";

import type { Announcement, ChangelogEntry } from "./types";

/**
 * Retrieves active announcements.
 * @param tenantId - Input parameter.
 */
export const getActiveAnnouncements = (tenantId?: string) =>
  api.get<Announcement[]>(`/announcements/active${tenantId ? `?tenantId=${tenantId}` : ""}`);

/**
 * Handles dismiss announcement.
 * @param announcementId - Input parameter.
 */
export const dismissAnnouncement = (announcementId: string) =>
  api.post<{ success: boolean }>(`/announcements/${announcementId}/dismiss`);

/**
 * Lists changelog.
 * @param page - Input parameter.
 * @param limit - Input parameter.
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
