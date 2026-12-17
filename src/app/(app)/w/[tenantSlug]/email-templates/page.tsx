"use client";

import { Suspense } from "react";
import Link from "next/link";
import { HistoryIcon, MailIcon, PlusIcon, ShieldAlertIcon } from "lucide-react";

import { PageHeader } from "@/components/molecules/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TENANT_PATHS } from "@/config/routes";
import { DeliveryLogsTable, SuppressionsTable, TemplatesTable } from "@/features/email-templates";
import { TENANT_PERMISSIONS, TenantPermissionGate, useActiveTenant } from "@/features/tenants";
import { useCan } from "@/lib/auth/capabilities";
import { usePersistedTab } from "@/lib/hooks";
import { useTenantHref } from "@/lib/tenancy";

const EMAIL_TABS = ["templates", "delivery-logs", "suppressions"] as const;

/** Renders the email templates page component. */
function EmailTemplatesPageContent() {
  const tenantHref = useTenantHref();
  const { activeTenantId } = useActiveTenant();
  const canCreate = useCan("email-templates", "create", activeTenantId);
  const canViewLogs = useCan("email-delivery-logs", "read", activeTenantId);
  const canViewSuppressions = useCan("email-suppressions", "read", activeTenantId);
  const allowedTabs = [
    "templates",
    ...(canViewLogs ? (["delivery-logs"] as const) : []),
    ...(canViewSuppressions ? (["suppressions"] as const) : []),
  ] as const;
  const [activeTab, setActiveTab] = usePersistedTab({
    defaultTab: "templates",
    allowedTabs: allowedTabs.length > 0 ? allowedTabs : EMAIL_TABS,
    storageKey: "email_templates_active_tab",
  });

  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.EMAIL_TEMPLATES_READ}>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <PageHeader
            title="Email Templates & Delivery"
            description="Create, customize, and manage responsive email templates, monitor delivery logs, and manage recipient suppressions."
          />
          {canCreate && (
            <TenantPermissionGate
              permission={TENANT_PERMISSIONS.EMAIL_TEMPLATES_WRITE}
              hideInsteadOfBanner
            >
              <Button
                asChild
                className="h-10 shrink-0 gap-2 rounded-xl px-4 font-semibold shadow-xs"
              >
                <Link href={tenantHref(TENANT_PATHS.EMAIL_TEMPLATE_NEW)}>
                  <PlusIcon className="size-4" />
                  <span>New Email Template</span>
                </Link>
              </Button>
            </TenantPermissionGate>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList>
            <TabsTrigger value="templates" className="gap-2">
              <MailIcon className="size-4" />
              <span>Templates</span>
            </TabsTrigger>
            {canViewLogs && (
              <TabsTrigger value="delivery-logs" className="gap-2">
                <HistoryIcon className="size-4" />
                <span>Delivery Logs</span>
              </TabsTrigger>
            )}
            {canViewSuppressions && (
              <TabsTrigger value="suppressions" className="gap-2">
                <ShieldAlertIcon className="size-4" />
                <span>Suppressions</span>
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="templates" className="mt-4">
            <TemplatesTable />
          </TabsContent>

          {canViewLogs && (
            <TabsContent value="delivery-logs" className="mt-4">
              <DeliveryLogsTable />
            </TabsContent>
          )}

          {canViewSuppressions && (
            <TabsContent value="suppressions" className="mt-4">
              <SuppressionsTable />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </TenantPermissionGate>
  );
}

/** Renders the email templates page component. */
export default function EmailTemplatesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <EmailTemplatesPageContent />
    </Suspense>
  );
}
