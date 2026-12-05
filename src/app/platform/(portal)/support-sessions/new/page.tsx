import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformPermissionGate } from "@/features/platform";
import { SupportRequestFormPage } from "@/features/support-approvals";

export const metadata = { title: "Request support access" };
/** Renders the new support request page component. */
export default function NewSupportRequestPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.SUPPORT_START}>
      <SupportRequestFormPage />
    </PlatformPermissionGate>
  );
}
