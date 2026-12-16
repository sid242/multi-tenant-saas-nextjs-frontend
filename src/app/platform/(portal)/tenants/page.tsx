import type { Metadata } from "next";

import { Typography } from "@/components/ui/typography";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformPermissionGate, TenantsTable } from "@/features/platform";

export const metadata: Metadata = {
  title: "Customer Workspaces | Platform Operator Portal",
  description: "Monitor and administer tenant organizations, database routing, and subscriptions.",
};

/** Renders the platform tenants page component. */
export default function PlatformTenantsPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.TENANTS_READ}>
      <div className="space-y-6">
        <div className="space-y-1">
          <Typography variant="h1" className="text-xl font-bold tracking-tight lg:text-xl">
            Customer Workspaces
          </Typography>
          <Typography variant="help">
            Multi-tenant organization lifecycle &bull; Database provisioning modes, subscription
            status, and audited troubleshooting
          </Typography>
        </div>

        <TenantsTable />
      </div>
    </PlatformPermissionGate>
  );
}
