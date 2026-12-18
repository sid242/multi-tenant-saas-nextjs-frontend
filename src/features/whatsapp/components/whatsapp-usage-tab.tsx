"use client";

import { useQuery } from "@tanstack/react-query";
import { BanknoteIcon, BarChart3Icon, GlobeIcon, MessageSquareIcon } from "lucide-react";

import { DataTable } from "@/components/organisms/data-table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api/errors";
import { formatDate } from "@/lib/format";

import { whatsAppUsageMessagesQueryOptions, whatsAppUsageSummaryQueryOptions } from "../queries";

/** Renders the WhatsApp usage tab component. */
export function WhatsAppUsageTab() {
  const {
    data: summary,
    isLoading: isLoadingSummary,
    isError: isSummaryError,
    error: summaryError,
    refetch: refetchSummary,
  } = useQuery(whatsAppUsageSummaryQueryOptions());
  const {
    data: usageRecords = [],
    isLoading: isLoadingRecords,
    isError: isRecordsError,
    error: recordsError,
    refetch: refetchRecords,
  } = useQuery(whatsAppUsageMessagesQueryOptions(50));

  return (
    <div className="space-y-6">
      {(isSummaryError || isRecordsError) && (
        <Alert variant="destructive" className="rounded-xl">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>
              {getErrorMessage(
                isSummaryError ? summaryError : recordsError,
                "Failed to load WhatsApp usage data.",
              )}
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (isSummaryError) void refetchSummary();
                if (isRecordsError) void refetchRecords();
              }}
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {/* Metric Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-sm font-medium">
              Total Messages Processed
            </CardTitle>
            <MessageSquareIcon className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoadingSummary ? "..." : (summary?.totalMessages ?? 0).toLocaleString()}
            </div>
            <p className="text-muted-foreground mt-1 text-xs">
              All inbound, outbound, and campaign messages
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-sm font-medium">
              Estimated Cost by Currency
            </CardTitle>
            <BanknoteIcon className="text-success h-4 w-4" />
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <p className="text-muted-foreground text-sm">Loading estimates…</p>
            ) : summary?.estimatedCostByCurrency?.length ? (
              <ul className="space-y-1 text-lg font-semibold tabular-nums">
                {summary?.estimatedCostByCurrency?.map(({ currency, estimatedCost }) => (
                  <li key={currency}>
                    {currency} {estimatedCost}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">No currency estimates available.</p>
            )}
            <p className="text-muted-foreground mt-1 text-xs">
              Estimated based on Meta Cloud API conversation rate cards
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-sm font-medium">
              Template Categories Breakdown
            </CardTitle>
            <BarChart3Icon className="text-primary h-4 w-4" />
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <div className="flex flex-wrap gap-1.5" role="status" aria-label="Loading breakdown">
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-5 w-24 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            ) : !summary?.categoryBreakdown?.length ? (
              <div className="text-muted-foreground text-sm">No usage recorded yet</div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {summary.categoryBreakdown.map((item) => (
                  <Badge key={item.category} variant="secondary" className="text-xs">
                    {item.category}: {item.count}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Usage Records Table */}
      <Card>
        <CardHeader>
          <CardTitle>Delivery &amp; Billing Audit Records</CardTitle>
          <CardDescription>
            Audit log of billed WhatsApp conversations, country of recipient, category, and rate
            card estimation.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingRecords ? (
            <div className="text-muted-foreground p-8 text-center text-sm">
              Loading usage history...
            </div>
          ) : usageRecords.length === 0 ? (
            <div className="text-muted-foreground rounded-lg border border-dashed p-8 text-center text-sm">
              No usage records found. As templates and messages are dispatched, billing entries will
              appear here.
            </div>
          ) : (
            <DataTable
              label="whatsapp usage tab"
              rows={usageRecords ?? []}
              getRowId={(rec) => rec.id}
              loading={false}
              emptyState={null}
              columns={[
                {
                  id: "column-0",
                  heading: <>Recipient Country</>,
                  cell: (rec) => {
                    return (
                      <>
                        <div className="flex items-center gap-1.5 font-medium">
                          <GlobeIcon className="text-muted-foreground h-3.5 w-3.5" />
                          <span>{rec.recipientCountry || "Global"}</span>
                        </div>
                      </>
                    );
                  },
                },
                {
                  id: "column-1",
                  heading: <>Category</>,
                  cell: (rec) => {
                    return (
                      <>
                        <Badge variant="outline" className="font-mono text-xs">
                          {rec.templateCategory}
                        </Badge>
                      </>
                    );
                  },
                },
                {
                  id: "column-2",
                  heading: <>Delivery Status</>,
                  cell: (rec) => {
                    return (
                      <>
                        <Badge variant="secondary" className="text-xs">
                          {rec.deliveryStatus}
                        </Badge>
                      </>
                    );
                  },
                },
                {
                  id: "column-3",
                  heading: <>Estimated Cost</>,
                  className: "font-medium text-success",
                  cell: (rec) => {
                    return (
                      <>
                        {rec?.currency} {rec?.estimatedCost}
                      </>
                    );
                  },
                },
                {
                  id: "column-4",
                  heading: <>Rate Card</>,
                  className: "text-muted-foreground font-mono text-xs",
                  cell: (rec) => {
                    return <>{rec.pricingRateCardVersion}</>;
                  },
                },
                {
                  id: "column-5",
                  heading: <>Provider Msg ID</>,
                  className: "text-muted-foreground font-mono text-xs",
                  cell: (rec) => {
                    return (
                      <>
                        {rec.providerMessageId ? `${rec.providerMessageId.slice(0, 16)}...` : "—"}
                      </>
                    );
                  },
                },
                {
                  id: "column-6",
                  heading: <>Timestamp</>,
                  className: "text-muted-foreground text-xs",
                  cell: (rec) => {
                    return <>{formatDate(rec.createdAt)}</>;
                  },
                },
              ]}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
