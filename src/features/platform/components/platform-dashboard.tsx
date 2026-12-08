"use client";

import Link from "next/link";
import { LifeBuoy, Plus } from "lucide-react";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { KpiStatCard } from "@/components/molecules/kpi-stat-card";
import { StatusBadge } from "@/components/molecules/status-badge";
import { ChartCard } from "@/components/organisms/chart-card";
import { DataTable } from "@/components/organisms/data-table";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { PLATFORM_ROUTES } from "@/config/routes";
import { isApiError } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/format";

import { hasPlatformPermission, PLATFORM_PERMISSION_KEYS as p } from "../permissions";
import { usePlatformMe, usePlatformSummary } from "../queries";

export function PlatformDashboard() {
  const { data: staff } = usePlatformMe();
  const summary = usePlatformSummary();
  if (isApiError(summary.error, 403))
    return <AccessRestrictedState description="Your role cannot view platform operations." />;
  if (summary.isError)
    return (
      <ErrorState
        message="Could not load platform operations."
        onRetry={() => void summary.refetch()}
      />
    );
  if (!summary.data)
    return (
      <div
        role="status"
        aria-label="Loading platform operations"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-32" />
        ))}
      </div>
    );
  const data = summary.data;
  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-balance">Platform operations</h1>
          <p className="text-muted-foreground text-sm">
            Workspace, staff and billing activity. Updated{" "}
            <time dateTime={data.generatedAt}>{formatDateTime(data.generatedAt)}</time>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {hasPlatformPermission(staff, p.SUPPORT_START) && (
            <Button asChild variant="outline">
              <Link href={PLATFORM_ROUTES.SUPPORT_SESSION_NEW}>
                <LifeBuoy aria-hidden="true" /> Start support session
              </Link>
            </Button>
          )}
          {hasPlatformPermission(staff, p.TENANTS_MANAGE) && (
            <Button asChild>
              <Link href={PLATFORM_ROUTES.TENANT_NEW}>
                <Plus aria-hidden="true" /> Provision workspace
              </Link>
            </Button>
          )}
        </div>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiStatCard
          label="Workspaces"
          value={data.workspaces.total}
          detail={`${data.workspaces.byStatus.ACTIVE ?? 0} active · ${data.workspaces.byStatus.SUSPENDED ?? 0} suspended`}
        />
        {data.staff && (
          <KpiStatCard
            label="Platform staff"
            value={data.staff.total}
            detail={`${data.staff.active} active accounts`}
          />
        )}
        {data.plans && (
          <KpiStatCard
            label="Commercial plans"
            value={data.plans.total}
            detail={`${data.plans.active} active tiers`}
          />
        )}
        {data.activeSupportSessions !== null && (
          <KpiStatCard
            label="Active support sessions"
            value={data.activeSupportSessions}
            detail="Unexpired delegations"
          />
        )}
      </div>
      <ChartCard
        title="Workspace status"
        description="Counts across all workspaces visible to your role and policies."
      >
        {data.workspaces.total === 0 ? (
          <EmptyState title="No visible workspaces" />
        ) : (
          <ul className="space-y-3">
            {Object.entries(data.workspaces.byStatus).map(([status, count]) => (
              <li key={status} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>{status.replaceAll("_", " ")}</span>
                  <span className="tabular-nums">{count}</span>
                </div>
                <Progress
                  value={(count / data.workspaces.total) * 100}
                  aria-label={`${status}: ${count} workspaces`}
                />
              </li>
            ))}
          </ul>
        )}
      </ChartCard>
      {data.recentAuditEvents !== null && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent operator activity</h2>
            <Button asChild variant="link">
              <Link href={PLATFORM_ROUTES.AUDIT_LOGS}>View audit logs</Link>
            </Button>
          </div>
          <DataTable
            label="Recent operator activity"
            rows={data.recentAuditEvents}
            getRowId={(row) => row.id}
            loading={false}
            emptyState={<EmptyState title="No operator events" />}
            columns={[
              {
                id: "actor",
                heading: "Actor",
                cell: (row) => row.actorName ?? row.actorEmail ?? "System",
              },
              { id: "action", heading: "Action", cell: (row) => row.action },
              { id: "target", heading: "Target", cell: (row) => row.targetType },
              {
                id: "time",
                heading: "Time",
                cell: (row) => (
                  <time dateTime={row.createdAt}>{formatDateTime(row.createdAt)}</time>
                ),
              },
            ]}
          />
        </section>
      )}
      {data.recentDatabaseOperations !== null && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Database operations</h2>
            <Button asChild variant="link">
              <Link href={PLATFORM_ROUTES.DATABASE_OPERATIONS}>View operations</Link>
            </Button>
          </div>
          <DataTable
            label="Recent database operations"
            rows={data.recentDatabaseOperations}
            getRowId={(row) => row.id}
            loading={false}
            emptyState={
              <EmptyState
                title="No recent database operations"
                description="Health and migration results appear after an operation has run."
              />
            }
            columns={[
              { id: "kind", heading: "Operation", cell: (row) => row.kind.replaceAll("_", " ") },
              {
                id: "status",
                heading: "Status",
                cell: (row) => (
                  <StatusBadge
                    label={row.status}
                    tone={
                      row.status === "SUCCEEDED"
                        ? "success"
                        : row.status === "FAILED"
                          ? "destructive"
                          : "info"
                    }
                  />
                ),
              },
              { id: "time", heading: "Requested", cell: (row) => formatDateTime(row.createdAt) },
            ]}
          />
        </section>
      )}
    </div>
  );
}
