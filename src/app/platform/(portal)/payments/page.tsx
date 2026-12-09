import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformPaymentsTable } from "@/features/billing";
import { PlatformPermissionGate } from "@/features/platform";

export const metadata = {
  title: "Payments & Refunds | SaaS Operator Portal",
  description: "Monitor workspace payments across test and live modes and issue Razorpay refunds.",
};

/** Renders the platform payments page component. */
export default function PlatformPaymentsPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.BILLING_READ}>
      <PlatformPaymentsTable />
    </PlatformPermissionGate>
  );
}
