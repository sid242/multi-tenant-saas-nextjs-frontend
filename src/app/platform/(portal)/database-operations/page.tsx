import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { DatabaseOperationsTable, PlatformPermissionGate } from "@/features/platform";

export const metadata = {
  title: "Tenant Database Operations | Internal Console",
  description:
    "Monitor schema versions, hybrid placement strategies, health latency & migration concurrency.",
};

/** Renders the platform database operations page component. */
export default function PlatformDatabaseOperationsPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.HEALTH_READ}>
      <DatabaseOperationsTable />
    </PlatformPermissionGate>
  );
}
