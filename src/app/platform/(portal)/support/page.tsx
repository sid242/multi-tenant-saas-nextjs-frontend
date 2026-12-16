import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformPermissionGate } from "@/features/platform";
import { PlatformSupportQueue } from "@/features/support";

export const metadata = {
  title: "Customer Support Queue",
  description: "Internal operator helpdesk queue, customer ticket triage, and user feedback.",
};

/** Renders the platform support page component. */
export default function PlatformSupportPage() {
  return (
    <PlatformPermissionGate
      permission={[
        PLATFORM_PERMISSION_KEYS.SUPPORT_TICKETS_READ,
        PLATFORM_PERMISSION_KEYS.FEEDBACK_READ,
      ]}
    >
      <div className="space-y-6">
        <PlatformSupportQueue />
      </div>
    </PlatformPermissionGate>
  );
}
