import { redirect } from "next/navigation";

import { PLATFORM_ROUTES } from "@/config/routes";

/** Renders the platform root page component. */
export default function PlatformRootPage() {
  redirect(PLATFORM_ROUTES.DASHBOARD);
}
