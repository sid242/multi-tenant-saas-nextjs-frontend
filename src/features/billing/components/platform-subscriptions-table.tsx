"use client";

import { useState } from "react";
import { LayersIcon } from "lucide-react";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { StatusBadge } from "@/components/molecules/status-badge";
import { DataTable, type DataTableColumn } from "@/components/organisms/data-table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usePlatformSubscriptions, type PlatformSubscriptionItem } from "@/features/plans";
import { ApiError } from "@/lib/api/errors";
import { formatDate } from "@/lib/format";

const subStatuses = {
  ACTIVE: { label: "Active", tone: "success" },
  TRIALING: { label: "Trialing", tone: "info" },
  PAST_DUE: { label: "Past Due", tone: "warning" },
  CANCELED: { label: "Canceled", tone: "destructive" },
  EXPIRED: { label: "Expired", tone: "neutral" },
} as const;

const columns: DataTableColumn<PlatformSubscriptionItem>[] = [
  {
    id: "tenant",
    heading: "Workspace",
    cell: (item) => (
      <div>
        <p className="font-medium">{item.tenant.name || item.tenant.id.slice(0, 8)}</p>
        {item.tenant.slug ? (
          <p className="text-muted-foreground font-mono text-xs">{item.tenant.slug}</p>
        ) : null}
      </div>
    ),
  },
  {
    id: "plan",
    heading: "Plan",
    cell: (item) => (
      <div className="flex items-center gap-2">
        <span className="font-medium">{item.plan.name || item.plan.key || "—"}</span>
        {item.subscription.billingInterval ? (
          <Badge variant="outline" className="text-xs uppercase">
            {item.subscription.billingInterval}
          </Badge>
        ) : null}
      </div>
    ),
  },
  {
    id: "status",
    heading: "Status",
    cell: (item) => {
      const meta = subStatuses[item.subscription.status as keyof typeof subStatuses] ?? {
        label: item.subscription.status,
        tone: "neutral" as const,
      };
      return <StatusBadge {...meta} />;
    },
  },
  {
    id: "periodEnd",
    heading: "Current Period End",
    className: "text-muted-foreground text-xs",
    cell: (item) =>
      item.subscription.currentPeriodEnd ? formatDate(item.subscription.currentPeriodEnd) : "—",
  },
  {
    id: "provider",
    heading: "Provider",
    className: "text-xs capitalize",
    cell: (item) => item.subscription.provider ?? "manual",
  },
];

/** Renders the platform subscriptions table component. */
export function PlatformSubscriptionsTable() {
  const [pagination, setPagination] = useState({ page: 1, pageSize: 15 });
  const { page, pageSize } = pagination;
  const { data, isLoading, error, refetch } = usePlatformSubscriptions({
    status: "ALL",
    billingInterval: "ALL",
  });

  const allRows = data?.subscriptions ?? [];
  const total = data?.total ?? allRows.length;
  const rows = allRows.slice((page - 1) * pageSize, page * pageSize);
  const forbidden = error instanceof ApiError && error.status === 403;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Workspace Subscriptions</CardTitle>
        <CardDescription>
          Active, trialing, and past-due subscriptions across all tenant workspaces.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {forbidden ? (
          <AccessRestrictedState description="Your platform role does not allow viewing subscriptions." />
        ) : error ? (
          <ErrorState
            message="Could not load workspace subscriptions."
            onRetry={() => void refetch()}
          />
        ) : (
          <DataTable
            label="Platform subscriptions"
            columns={columns}
            rows={rows}
            getRowId={(item) => item.subscription.id}
            loading={isLoading}
            emptyState={
              <EmptyState icon={<LayersIcon aria-hidden="true" />} title="No subscriptions found" />
            }
            pagination={{
              currentPage: page,
              pageSize,
              totalPages: Math.max(1, Math.ceil(total / pageSize)),
              totalItems: total,
              itemLabel: "subscriptions",
              onPageChange: (next) => setPagination({ page: next, pageSize }),
              onPageSizeChange: (limit) => setPagination({ page: 1, pageSize: limit }),
            }}
          />
        )}
      </CardContent>
    </Card>
  );
}
