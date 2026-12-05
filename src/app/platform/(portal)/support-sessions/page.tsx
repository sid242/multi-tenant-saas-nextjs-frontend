import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformSupportApprovals } from "@/features/access/support-approvals";
import { PlatformPermissionGate, SupportSessionsTable } from "@/features/platform";

export const metadata = {
  title: "Audited Customer Support Delegation | Internal Console",
  description:
    "Time-bound, purpose-limited cross-tenant delegation with zero standing customer privileges.",
};

/** Renders the platform support sessions page component. */
export default function PlatformSupportSessionsPage() {
  return (
    <PlatformPermissionGate
      permission={[
        PLATFORM_PERMISSION_KEYS.SUPPORT_START,
        PLATFORM_PERMISSION_KEYS.SUPPORT_END,
        PLATFORM_PERMISSION_KEYS.SUPPORT_APPROVE,
      ]}
    >
      <div className="space-y-6">
        <PlatformPermissionGate
          permission={[
            PLATFORM_PERMISSION_KEYS.SUPPORT_START,
            PLATFORM_PERMISSION_KEYS.SUPPORT_END,
          ]}
          hideInsteadOfBanner
        >
          <SupportSessionsTable />
        </PlatformPermissionGate>
        <PlatformSupportApprovals />
      </div>
    </PlatformPermissionGate>
  );
}
