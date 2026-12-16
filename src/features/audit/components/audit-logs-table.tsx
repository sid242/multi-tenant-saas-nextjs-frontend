"use client";

import { useMemo, useState } from "react";
import {
  DownloadIcon,
  FileCodeIcon,
  RefreshCwIcon,
  SearchIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  ShieldXIcon,
} from "lucide-react";
import { toast } from "sonner";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { FilterBar } from "@/components/molecules/filter-bar";
import { FormSelect } from "@/components/molecules/forms";
import { StatusBadge } from "@/components/molecules/status-badge";
import { DataTable } from "@/components/organisms/data-table";
import { JsonDiffInspector } from "@/components/organisms/json-diff-inspector";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useTenantMembers } from "@/features/tenants";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { useCan, usePermission } from "@/lib/auth/capabilities";
import { formatDate } from "@/lib/format";

import { exportTenantAuditLogs, verifyTenantAuditChain } from "../api";
import { useTenantAuditLogs } from "../queries";
import type { AuditLog, AuditLogsFilter } from "../types";

interface AuditLogsTableProps {
  tenantId: string;
  isExportAllowed?: boolean;
}

interface FilterFormState {
  page: number;
  limit: number;
  search: string;
  result: string;
  source: string;
  startDate: string;
  endDate: string;
  actorUserId: string;
  action: string;
}

/** Renders the audit logs table component. */
export function AuditLogsTable({ tenantId, isExportAllowed = true }: AuditLogsTableProps) {
  const readPermission = usePermission("audit:read", tenantId);
  const exportPermission = usePermission("audit:export", tenantId);
  const membersPermission = usePermission(TENANT_PERMISSIONS.MEMBERS_READ, tenantId);
  const readPolicy = useCan("audit", "read", tenantId);
  const exportPolicy = useCan("audit", "export", tenantId);
  const canExport = exportPermission && exportPolicy && isExportAllowed;
  const { data: members = [] } = useTenantMembers(tenantId, {
    enabled: Boolean(tenantId) && membersPermission,
  });
  const actorOptions = useMemo(
    () => [
      { value: "", label: "All actors" },
      ...members.map((member) => ({
        value: member.userId,
        label: member.name ? `${member.name} (${member.email})` : member.email,
      })),
    ],
    [members],
  );
  const [filters, setFilters] = useState<FilterFormState>({
    page: 1,
    limit: 20,
    search: "",
    result: "ALL",
    source: "ALL",
    startDate: "",
    endDate: "",
    actorUserId: "",
    action: "",
  });

  const [activeLogForDetails, setActiveLogForDetails] = useState<AuditLog | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [chainStatus, setChainStatus] = useState<"unchecked" | "verified" | "unverified">(
    "unchecked",
  );

  const handleVerifyChain = async () => {
    setIsVerifying(true);
    try {
      const result = await verifyTenantAuditChain(tenantId);
      if (result?.verified) {
        setChainStatus("verified");
        toast.success(
          `Cryptographic Audit Chain Verified: ${result.totalChecked} records validated without tampering.`,
        );
      } else {
        setChainStatus("unverified");
        toast.error(result?.error || "Audit chain verification detected potential tampering");
      }
    } catch (verifyError) {
      setChainStatus("unchecked");
      toast.error(getErrorMessage(verifyError) || "Failed to verify cryptographic audit chain");
    } finally {
      setIsVerifying(false);
    }
  };

  const queryFilters: AuditLogsFilter = useMemo(() => {
    return {
      page: filters.page,
      limit: filters.limit,
      search: filters.search || undefined,
      result: filters.result !== "ALL" ? filters.result : undefined,
      source: filters.source !== "ALL" ? filters.source : undefined,
      startDate: filters.startDate ? new Date(filters.startDate).toISOString() : undefined,
      endDate: filters.endDate ? new Date(filters.endDate).toISOString() : undefined,
      actorUserId: filters.actorUserId || undefined,
      action: filters.action || undefined,
    };
  }, [filters]);

  const { data, isLoading, isFetching, refetch, error } = useTenantAuditLogs(
    tenantId,
    queryFilters,
  );

  const handleExportCsv = async () => {
    if (!canExport) {
      toast.error(
        "Audit log export is not available on your current plan. Please upgrade to Pro or Enterprise.",
      );
      return;
    }

    try {
      setIsExporting(true);
      const blob = await exportTenantAuditLogs(tenantId, queryFilters, "csv");
      const url = window.URL.createObjectURL(blob);
      const downloadLink = document.createElement("a");
      downloadLink.href = url;
      downloadLink.download = `audit-logs-${tenantId}-${Date.now()}.csv`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(downloadLink);
      toast.success("Audit logs exported to CSV successfully");
    } catch {
      toast.error("Failed to export audit logs. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const getResultBadge = (result: string) => {
    switch (result?.toUpperCase?.()) {
      case "SUCCESS":
        return (
          <Badge
            variant="outline"
            className="border-success/30 bg-success/10 text-success dark:bg-success/10 dark:text-success"
          >
            <ShieldCheckIcon className="text-success mr-1 h-3 w-3" />
            SUCCESS
          </Badge>
        );
      case "DENIED":
        return (
          <Badge
            variant="outline"
            className="border-warning/30 bg-warning/10 text-warning dark:bg-warning/10 dark:text-warning"
          >
            <ShieldAlertIcon className="text-warning mr-1 h-3 w-3" />
            DENIED
          </Badge>
        );
      case "FAILURE":
      default:
        return (
          <Badge
            variant="outline"
            className="border-destructive/30 bg-destructive/10 text-destructive dark:bg-destructive/10 dark:text-destructive"
          >
            <ShieldXIcon className="text-destructive mr-1 h-3 w-3" />
            {result || "FAILURE"}
          </Badge>
        );
    }
  };

  const getSourceBadge = (source: string) => {
    switch (source?.toUpperCase?.()) {
      case "DIRECT":
        return <Badge variant="secondary">Direct</Badge>;
      case "GROUP":
        return (
          <Badge variant="default" className="bg-info">
            Group
          </Badge>
        );
      case "IMPERSONATION":
        return <Badge variant="destructive">Impersonated</Badge>;
      case "SYSTEM":
        return <Badge variant="outline">System</Badge>;
      case "JOB":
        return <Badge variant="outline">Background Job</Badge>;
      default:
        return <Badge variant="secondary">{source}</Badge>;
    }
  };

  if (!readPermission || !readPolicy || isApiError(error, 403))
    return <AccessRestrictedState description="You cannot view this audit trail." />;
  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />;
  return (
    <Card className="shadow-xs">
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-lg">Security & Audit Trail</CardTitle>
          <CardDescription>
            Append-only compliance log of security actions, user access, and configuration changes.
          </CardDescription>
        </div>

        <div className="flex items-center gap-2">
          <span role="status">
            <StatusBadge
              tone={
                chainStatus === "verified"
                  ? "success"
                  : chainStatus === "unverified"
                    ? "warning"
                    : "neutral"
              }
              label={
                isVerifying
                  ? "Checking audit chain"
                  : chainStatus === "verified"
                    ? "Audit chain verified"
                    : chainStatus === "unverified"
                      ? "Audit chain could not be verified"
                      : "Audit chain unchecked"
              }
            />
          </span>
          <Button variant="outline" size="sm" onClick={handleVerifyChain} disabled={isVerifying}>
            <ShieldCheckIcon
              className={`text-success mr-2 h-4 w-4 ${isVerifying ? "animate-spin" : ""}`}
            />
            {isVerifying ? "Verifying..." : "Verify Chain"}
          </Button>

          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCwIcon className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          {canExport && (
            <Button variant="default" size="sm" onClick={handleExportCsv} disabled={isExporting}>
              <DownloadIcon className="mr-2 h-4 w-4" />
              {isExporting ? "Exporting..." : "Export CSV"}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Filters Bar */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <SearchIcon className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
            <Input
              aria-label="Search audit records"
              placeholder="Search action, IP, resource ID, or reason..."
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))}
              className="pl-9"
            />
          </div>

          <div>
            <Select
              value={filters.result}
              onValueChange={(val) => setFilters((prev) => ({ ...prev, result: val, page: 1 }))}
            >
              <SelectTrigger aria-label="Filter by result">
                <SelectValue placeholder="Result: All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Results</SelectItem>
                <SelectItem value="SUCCESS">Success</SelectItem>
                <SelectItem value="DENIED">Denied</SelectItem>
                <SelectItem value="FAILURE">Failure</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Select
              value={filters.source}
              onValueChange={(val) => setFilters((prev) => ({ ...prev, source: val, page: 1 }))}
            >
              <SelectTrigger aria-label="Filter by source">
                <SelectValue placeholder="Source: All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Sources</SelectItem>
                <SelectItem value="DIRECT">Direct Action</SelectItem>
                <SelectItem value="GROUP">User Group</SelectItem>
                <SelectItem value="IMPERSONATION">Impersonation</SelectItem>
                <SelectItem value="SYSTEM">System</SelectItem>
                <SelectItem value="JOB">Job / Worker</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Alert role="status">
          <AlertTitle>
            {chainStatus === "verified"
              ? "Audit chain verified"
              : chainStatus === "unverified"
                ? "Audit chain integrity failure"
                : "Audit chain verification pending"}
          </AlertTitle>
          <AlertDescription>
            {chainStatus === "unchecked"
              ? "Run chain verification to check these records. Unchecked records are not claimed to be verified."
              : chainStatus === "verified"
                ? "The last requested verification completed successfully."
                : "Review the verification result before relying on this audit chain."}
          </AlertDescription>
        </Alert>
        <FilterBar
          label="Audit filters"
          onResetFilters={() =>
            setFilters((previous) => ({
              ...previous,
              startDate: "",
              endDate: "",
              actorUserId: "",
              action: "",
              page: 1,
            }))
          }
          filters={[
            {
              id: "action",
              label: "Action",
              priority: "always",
              active: Boolean(filters.action),
              render: (
                <Input
                  aria-label="Action"
                  placeholder="Filter by action…"
                  value={filters.action}
                  onChange={(event) =>
                    setFilters((previous) => ({
                      ...previous,
                      action: event.target.value,
                      page: 1,
                    }))
                  }
                  className="h-9 rounded-xl"
                />
              ),
            },
            {
              id: "actorUserId",
              label: "Actor",
              priority: "primary",
              active: Boolean(filters.actorUserId),
              render:
                members.length > 0 ? (
                  <FormSelect
                    aria-label="Actor"
                    placeholder="All actors"
                    searchPlaceholder="Search member…"
                    value={filters.actorUserId}
                    options={actorOptions}
                    onValueChange={(selected) => {
                      const val =
                        selected && !Array.isArray(selected) ? String(selected.value) : "";
                      setFilters((previous) => ({
                        ...previous,
                        actorUserId: val,
                        page: 1,
                      }));
                    }}
                    containerClassName="md:w-56"
                  />
                ) : (
                  <Input
                    aria-label="Actor user ID"
                    placeholder="Actor user ID…"
                    value={filters.actorUserId}
                    onChange={(event) =>
                      setFilters((previous) => ({
                        ...previous,
                        actorUserId: event.target.value,
                        page: 1,
                      }))
                    }
                    className="h-9 rounded-xl md:w-48"
                  />
                ),
            },
            {
              id: "startDate",
              label: "From",
              priority: "secondary",
              active: Boolean(filters.startDate),
              render: (
                <DatePicker
                  includeTime
                  ariaLabel="From"
                  value={filters.startDate}
                  onChange={(value) =>
                    setFilters((previous) => ({
                      ...previous,
                      startDate: value,
                      page: 1,
                    }))
                  }
                />
              ),
            },
            {
              id: "endDate",
              label: "To",
              priority: "secondary",
              active: Boolean(filters.endDate),
              render: (
                <DatePicker
                  includeTime
                  ariaLabel="To"
                  value={filters.endDate}
                  min={filters.startDate || undefined}
                  onChange={(value) =>
                    setFilters((previous) => ({
                      ...previous,
                      endDate: value,
                      page: 1,
                    }))
                  }
                />
              ),
            },
          ]}
        />
        {/* Data Table */}
        <div className="border-border rounded-md border">
          <DataTable
            label="audit logs table"
            rows={data?.items ?? []}
            getRowId={(log) => String(log.id)}
            loading={isLoading}
            emptyState={
              <EmptyState
                title="No records to display"
                description={<>No audit records found matching the current filters.</>}
              />
            }
            columns={[
              {
                id: "field-0",
                heading: <>Timestamp</>,
                className: "text-muted-foreground font-mono text-xs",
                cell: (log) => {
                  return <time dateTime={log.createdAt}>{formatDate(log.createdAt)}</time>;
                },
              },
              {
                id: "field-1",
                heading: <>Action</>,
                cell: (log) => {
                  return (
                    <>
                      <span className="font-mono text-xs font-semibold">{log.action}</span>
                    </>
                  );
                },
              },
              {
                id: "field-2",
                heading: <>Result</>,
                cell: (log) => {
                  return <>{getResultBadge(log.result)}</>;
                },
              },
              {
                id: "field-3",
                heading: <>Source</>,
                cell: (log) => {
                  return <>{getSourceBadge(log.source)}</>;
                },
              },
              {
                id: "field-4",
                heading: <>Actor</>,
                cell: (log) => {
                  return (
                    <>
                      <div className="text-xs">
                        <div className="font-medium">{log.actorName || "System / API"}</div>
                        <div className="text-muted-foreground">
                          {log.actorEmail || log.actorUserId || "—"}
                        </div>
                      </div>
                    </>
                  );
                },
              },
              {
                id: "field-5",
                heading: <>Target / Resource</>,
                cell: (log) => {
                  return (
                    <>
                      <div className="text-xs">
                        <div className="font-medium">
                          {log.resourceType || log.entityType || "—"}
                        </div>
                        <div className="text-muted-foreground max-w-35 truncate font-mono">
                          {log.resourceId || log.entityId || "—"}
                        </div>
                      </div>
                    </>
                  );
                },
              },
              {
                id: "field-6",
                heading: <>Details</>,
                className: "text-right",
                cell: (log) => {
                  return (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Inspect ${log.action} event`}
                        onClick={() => setActiveLogForDetails(log)}
                      >
                        <FileCodeIcon className="h-4 w-4" />
                      </Button>
                    </>
                  );
                },
              },
            ]}
          />
        </div>

        {/* Pagination bar */}
        {(data?.total ?? 0) > filters.limit && (
          <div className="flex items-center justify-between pt-2">
            <span className="text-muted-foreground text-xs">
              Showing {(filters.page - 1) * filters.limit + 1} -{" "}
              {Math.min(filters.page * filters.limit, data?.total ?? 0)} of {data?.total ?? 0}{" "}
              events
            </span>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={filters.page <= 1}
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={filters.page * filters.limit >= (data?.total ?? 0)}
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      {/* Details Sheet */}
      <Sheet
        open={Boolean(activeLogForDetails)}
        onOpenChange={(open) => !open && setActiveLogForDetails(null)}
      >
        <SheetContent className="w-full overflow-y-auto p-5 sm:max-w-3xl">
          <SheetHeader>
            <SheetTitle>Audit Event Details</SheetTitle>
            <SheetDescription>
              Inspection of security event #{activeLogForDetails?.id}
            </SheetDescription>
          </SheetHeader>

          {activeLogForDetails && (
            <div className="space-y-4 pt-2 text-xs">
              <div className="bg-muted/40 grid grid-cols-2 gap-3 rounded-lg border p-3 font-mono">
                <div>
                  <span className="text-muted-foreground">Action:</span>{" "}
                  {activeLogForDetails.action}
                </div>
                <div>
                  <span className="text-muted-foreground">Result:</span>{" "}
                  {activeLogForDetails.result}
                </div>
                <div>
                  <span className="text-muted-foreground">Source:</span>{" "}
                  {activeLogForDetails.source}
                </div>
                <div>
                  <span className="text-muted-foreground">IP Address:</span>{" "}
                  {activeLogForDetails.ipAddress || "—"}
                </div>
                <div>
                  <span className="text-muted-foreground">Request ID:</span>{" "}
                  {activeLogForDetails.requestId || "—"}
                </div>
                <div>
                  <span className="text-muted-foreground">Correlation ID:</span>{" "}
                  {activeLogForDetails.correlationId || "—"}
                </div>
              </div>

              {activeLogForDetails.reason && (
                <div>
                  <div className="text-muted-foreground mb-1 font-semibold">
                    Reason / Explanation:
                  </div>
                  <div className="bg-muted/20 rounded-md border p-2">
                    {activeLogForDetails.reason}
                  </div>
                </div>
              )}

              {activeLogForDetails.metadataChange && (
                <StatusBadge
                  tone="info"
                  label={activeLogForDetails.metadataChange.changedFieldCount + " changed fields"}
                />
              )}
              {(activeLogForDetails.metadataBefore || activeLogForDetails.metadataAfter) && (
                <JsonDiffInspector
                  before={activeLogForDetails.metadataBefore}
                  after={activeLogForDetails.metadataAfter}
                />
              )}
              {activeLogForDetails.metadata &&
                !activeLogForDetails.metadataBefore &&
                !activeLogForDetails.metadataAfter && (
                  <div>
                    <div className="text-muted-foreground mb-1 font-semibold">
                      Metadata (Redacted):
                    </div>
                    <pre className="bg-muted text-muted-foreground overflow-x-auto rounded-md p-3 font-mono text-xs">
                      {JSON.stringify(activeLogForDetails.metadata, null, 2)}
                    </pre>
                  </div>
                )}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </Card>
  );
}
