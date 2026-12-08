import type { Metadata } from "next";
import { cookies } from "next/headers";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { AnnouncementsManager } from "@/features/announcements-admin/components/announcements-manager";
import {
  announcementsAdminKeys,
  type AdminAnnouncement,
  type ChangelogResponse,
} from "@/features/announcements-admin/queries";
import { PLATFORM_STAFF_COOKIE } from "@/lib/auth/constants";
import { backendJson, getServerQueryClient } from "@/lib/query/server";

export const metadata: Metadata = {
  title: "Announcements & Changelog",
};

export default async function PlatformAnnouncementsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(PLATFORM_STAFF_COOKIE)?.value;
  const queryClient = getServerQueryClient();

  if (token) {
    await Promise.all([
      queryClient
        .prefetchQuery({
          queryKey: announcementsAdminKeys.list(),
          queryFn: () => backendJson<AdminAnnouncement[]>("/announcements/platform", token),
        })
        .catch(() => {}),
      queryClient
        .prefetchQuery({
          queryKey: announcementsAdminKeys.changelog(1),
          queryFn: () =>
            backendJson<ChangelogResponse>("/announcements/changelog?page=1&limit=20", token),
        })
        .catch(() => {}),
    ]);
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <AnnouncementsManager />
    </HydrationBoundary>
  );
}
