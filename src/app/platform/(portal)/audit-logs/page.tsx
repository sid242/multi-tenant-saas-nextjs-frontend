import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { AuditLogsTable, PlatformPermissionGate } from "@/features/platform";

export const metadata = {
  title: "Platform Compliance Audit Trail | Internal Console",
  description:
    "Security and compliance audit trail inspecting all operator actions across the platform.",
};

/** Renders the platform audit logs page component. */
export default function PlatformAuditLogsPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.AUDIT_READ}>
      <AuditLogsTable />
    </PlatformPermissionGate>
  );
}
