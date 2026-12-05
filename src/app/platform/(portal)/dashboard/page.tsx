import type { Metadata } from "next";

import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformDashboard, PlatformPermissionGate } from "@/features/platform";

export const metadata: Metadata = {
  title: "Operations Dashboard | Platform Control Plane",
  description:
    "Real-time telemetry, multi-tenant workspace provisioning, and security compliance overview.",
};

/** Renders the platform dashboard page component. */
export default function PlatformDashboardPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.TENANTS_READ}>
      <PlatformDashboard />
    </PlatformPermissionGate>
  );
}
