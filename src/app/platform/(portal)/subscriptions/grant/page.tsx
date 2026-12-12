import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { SubscriptionGrantFormPage } from "@/features/plans";
import { PlatformPermissionGate } from "@/features/platform";

export default function GrantPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.BILLING_GRANT_PLAN}>
      <SubscriptionGrantFormPage />
    </PlatformPermissionGate>
  );
}
