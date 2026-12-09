import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformSubscriptionsTable } from "@/features/billing";
import { PlatformPermissionGate } from "@/features/platform";

export const metadata = {
  title: "Workspace Subscriptions | SaaS Operator Portal",
  description: "Inspect active, trialing, and past-due tenant subscriptions.",
};

/** Renders the platform subscriptions page component. */
export default function PlatformSubscriptionsPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.BILLING_READ}>
      <PlatformSubscriptionsTable />
    </PlatformPermissionGate>
  );
}
