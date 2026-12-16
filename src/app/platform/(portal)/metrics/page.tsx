import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformMetricsDashboard } from "@/features/analytics";
import { PlatformPermissionGate } from "@/features/platform";

export const metadata = {
  title: "Platform Executive Metrics",
  description: "Global KPIs, plan distributions, storage aggregates, and system growth trends.",
};

/** Renders the platform metrics page component. */
export default function PlatformMetricsPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.METRICS_READ}>
      <div className="space-y-6">
        <PlatformMetricsDashboard />
      </div>
    </PlatformPermissionGate>
  );
}
