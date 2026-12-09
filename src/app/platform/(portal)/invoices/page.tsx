import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformInvoicesTable } from "@/features/billing";
import { PlatformPermissionGate } from "@/features/platform";

export const metadata = {
  title: "Platform Invoices | SaaS Operator Portal",
  description: "View all GST-itemized invoices issued across tenant workspaces.",
};

/** Renders the platform invoices page component. */
export default function PlatformInvoicesPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.BILLING_READ}>
      <PlatformInvoicesTable />
    </PlatformPermissionGate>
  );
}
