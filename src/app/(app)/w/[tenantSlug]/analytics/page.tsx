"use client";

import { Activity, BarChart3, FileSpreadsheet } from "lucide-react";

import { PageHeader } from "@/components/molecules/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ActivityFeedTimeline,
  AnalyticsActivityChart,
  AnalyticsKpiCards,
  ReportsManager,
} from "@/features/analytics";
import { TENANT_PERMISSIONS, TenantPermissionGate, useActiveTenant } from "@/features/tenants";
import { useCan, usePermission } from "@/lib/auth/capabilities";
import { usePersistedTab } from "@/lib/hooks";

const ANALYTICS_TABS = ["overview", "activity", "reports"] as const;

/** Renders the analytics page component. */
export default function AnalyticsPage() {
  const { activeTenant } = useActiveTenant();
  const overviewPolicy = useCan("analytics", "read", activeTenant?.id ?? null);
  const activityPolicy = useCan("activity", "read", activeTenant?.id ?? null);
  const canOverview =
    usePermission(TENANT_PERMISSIONS.ANALYTICS_READ, activeTenant?.id ?? null) && overviewPolicy;
  const canActivity =
    usePermission(TENANT_PERMISSIONS.ACTIVITY_READ, activeTenant?.id ?? null) && activityPolicy;
  const policyReports = useCan("reports", "read", activeTenant?.id ?? null);
  const canReports =
    usePermission(TENANT_PERMISSIONS.REPORTS_READ, activeTenant?.id ?? null) && policyReports;
  const allowedTabs = ANALYTICS_TABS.filter(
    (tab) => ({ overview: canOverview, activity: canActivity, reports: canReports })[tab],
  );
  const [activeTab, setActiveTab] = usePersistedTab({
    defaultTab: "overview",
    allowedTabs,
    storageKey: "analytics_active_tab",
  });

  return (
    <TenantPermissionGate
      permission={[
        TENANT_PERMISSIONS.ANALYTICS_READ,
        TENANT_PERMISSIONS.ACTIVITY_READ,
        TENANT_PERMISSIONS.REPORTS_READ,
      ]}
    >
      <div className="grid min-w-0 gap-6">
        <PageHeader
          title="Analytics & Reports"
          description={`Usage metrics, security health, audit activity, and report exports for ${activeTenant?.name ?? "your organization"}.`}
        />

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-muted/70 border-border/50 border">
            {canOverview && (
              <TabsTrigger value="overview" className="gap-2 text-xs">
                <BarChart3 className="size-3.5" />
                Overview & Metrics
              </TabsTrigger>
            )}
            {canActivity && (
              <TabsTrigger value="activity" className="gap-2 text-xs">
                <Activity className="size-3.5" />
                Activity Feed
              </TabsTrigger>
            )}
            {canReports && (
              <TabsTrigger value="reports" className="gap-2 text-xs">
                <FileSpreadsheet className="size-3.5" />
                Reports & Exports
              </TabsTrigger>
            )}
          </TabsList>

          {canOverview && (
            <TabsContent value="overview" className="space-y-6 outline-none">
              <AnalyticsKpiCards />
              <AnalyticsActivityChart />
            </TabsContent>
          )}

          {canActivity && (
            <TabsContent value="activity" className="space-y-6 outline-none">
              <ActivityFeedTimeline />
            </TabsContent>
          )}

          {canReports && (
            <TabsContent value="reports" className="space-y-6 outline-none">
              <ReportsManager />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </TenantPermissionGate>
  );
}
