import type { Metadata } from "next";

import { NotificationInbox } from "@/features/notifications";

export const metadata: Metadata = { title: "Notifications · Platform Console" };
export default function PlatformNotificationInboxPage() {
  return <NotificationInbox scope="platform" />;
}
