"use client";

import { useMemo, useState } from "react";
import { LayersIcon, SearchIcon } from "lucide-react";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { StatusBadge } from "@/components/molecules/status-badge";
import { DataTable, type DataTableColumn } from "@/components/organisms/data-table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Typography } from "@/components/ui/typography";
import { usePlatformSubscriptions, type PlatformSubscriptionItem } from "@/features/plans";
import { ApiError } from "@/lib/api/errors";
import { formatDate } from "@/lib/format";
import { useDebouncedValue } from "@/lib/hooks";
import { useTranslation } from "@/lib/i18n";

import { SUBSCRIPTION_STATUS_META } from "../billing.constants";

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
        {item.subscription?.isComplimentary ? (
          <Badge title={item.subscription?.grantReason ?? undefined}>Complimentary</Badge>
        ) : null}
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
      const meta = SUBSCRIPTION_STATUS_META[
        item.subscription.status as keyof typeof SUBSCRIPTION_STATUS_META
      ] ?? {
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
    cell: (item) => (
      <span className="text-xs capitalize">{item.subscription.provider ?? "manual"}</span>
    ),
  },
];

/** Renders the platform subscriptions table component. */
export function PlatformSubscriptionsTable() {
  const { t } = useTranslation();
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 15,
    grantFilter: "all",
    statusFilter: "ALL" as "ALL" | "ACTIVE" | "TRIALING" | "PAST_DUE" | "CANCELED" | "EXPIRED",
    billingInterval: "ALL" as "ALL" | "MONTHLY" | "ANNUAL",
  });
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 250);
  const { page, pageSize, grantFilter, statusFilter, billingInterval } = pagination;
  const { data, isLoading, error, refetch } = usePlatformSubscriptions({
    search: debouncedSearch || undefined,
    complimentary:
      grantFilter === "all" ? undefined : grantFilter === "complimentary" ? "true" : "false",
    status: statusFilter,
    billingInterval,
  });

  const allRows = useMemo(() => data?.subscriptions ?? [], [data?.subscriptions]);
  const total = data?.total ?? allRows.length;
  const activeCount = useMemo(
    () => allRows.filter((item) => item.subscription.status === "ACTIVE").length,
    [allRows],
  );
  const trialingCount = useMemo(
    () => allRows.filter((item) => item.subscription.status === "TRIALING").length,
    [allRows],
  );
  const complimentaryCount = useMemo(
    () => allRows.filter((item) => item.subscription.isComplimentary).length,
    [allRows],
  );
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
      <CardContent className="space-y-4">
        {!forbidden && !error && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-muted/30 rounded-xl border p-3">
              <Typography variant="help" className="font-mono uppercase">
                Total Subscriptions
              </Typography>
              <div className="mt-1 text-xl font-bold tabular-nums">{total}</div>
            </div>
            <div className="bg-muted/30 rounded-xl border p-3">
              <Typography variant="help" className="font-mono uppercase">
                Active
              </Typography>
              <div className="text-success mt-1 text-xl font-bold tabular-nums">{activeCount}</div>
            </div>
            <div className="bg-muted/30 rounded-xl border p-3">
              <Typography variant="help" className="font-mono uppercase">
                Trialing
              </Typography>
              <div className="text-info mt-1 text-xl font-bold tabular-nums">{trialingCount}</div>
            </div>
            <div className="bg-muted/30 rounded-xl border p-3">
              <Typography variant="help" className="font-mono uppercase">
                Complimentary Grants
              </Typography>
              <div className="mt-1 text-xl font-bold tabular-nums">{complimentaryCount}</div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-52 flex-1 sm:max-w-xs">
            <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              aria-label="Search subscriptions"
              placeholder="Search workspace or slug…"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPagination((current) => ({ ...current, page: 1 }));
              }}
              className="h-9 pl-9 text-xs"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(value) =>
              setPagination((current) => ({
                ...current,
                statusFilter: value as typeof statusFilter,
                page: 1,
              }))
            }
          >
            <SelectTrigger aria-label="Filter by subscription status" className="h-9 w-40 text-xs">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="TRIALING">Trialing</SelectItem>
              <SelectItem value="PAST_DUE">Past Due</SelectItem>
              <SelectItem value="CANCELED">Canceled</SelectItem>
              <SelectItem value="EXPIRED">Expired</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={billingInterval}
            onValueChange={(value) =>
              setPagination((current) => ({
                ...current,
                billingInterval: value as typeof billingInterval,
                page: 1,
              }))
            }
          >
            <SelectTrigger aria-label="Filter by billing interval" className="h-9 w-40 text-xs">
              <SelectValue placeholder="All Intervals" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Cadences</SelectItem>
              <SelectItem value="MONTHLY">Monthly</SelectItem>
              <SelectItem value="ANNUAL">Annual</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={grantFilter}
            onValueChange={(value) =>
              setPagination((current) => ({ ...current, grantFilter: value, page: 1 }))
            }
          >
            <SelectTrigger aria-label={t("billingGrants.type")} className="h-9 w-48 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Grant Types</SelectItem>
              <SelectItem value="complimentary">{t("billingGrants.COMPLIMENTARY")}</SelectItem>
              <SelectItem value="paid">Standard Paid</SelectItem>
            </SelectContent>
          </Select>
        </div>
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
              onPageChange: (next) => setPagination((current) => ({ ...current, page: next })),
              onPageSizeChange: (limit) =>
                setPagination((current) => ({ ...current, page: 1, pageSize: limit })),
            }}
          />
        )}
      </CardContent>
    </Card>
  );
}
