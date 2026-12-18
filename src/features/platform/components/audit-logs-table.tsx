"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import { Code2, Download, Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { TablePagination } from "@/components/molecules/table-pagination";
import { DataTable } from "@/components/organisms/data-table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api/errors";
import { formatDate } from "@/lib/format";
import {
  useDebouncedCallback,
  useSearchQueryParams,
  useTableColumns,
  type UseTableColumnsReturn,
} from "@/lib/hooks";

import { exportPlatformAuditLogs, type PlatformAuditVerifyResult } from "../api";
import { usePlatformAuditLogs, useVerifyPlatformAuditChain } from "../queries";
import type { PlatformAuditLog } from "../schemas";
import {
  AUDIT_LOG_COLUMN_LABELS,
  AUDIT_LOG_COLUMNS,
  type AuditLogColumnId,
} from "./audit-logs-table.columns";

export function AuditLogsTable() {
  const { get, getNumber, setParam, setParams } = useSearchQueryParams();
  const [searchInput, setSearchInput] = useState<string>(() => get("q") ?? "");

  const syncSearchParam = useDebouncedCallback((val: string) => {
    setParams({ q: val.trim() || null, page: null }, { mode: "replace", scroll: false });
  }, 250);

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e?.target?.value ?? "";
    setSearchInput(val);
    syncSearchParam.run(val);
  };

  const actionFilter = get("action") ?? "ALL";
  const targetTypeFilter = get("targetType") ?? "ALL";
  const startDate = get("startDate") ?? "";
  const endDate = get("endDate") ?? "";
  const handleActionChange = (val: string) => {
    setParams(
      { action: val === "ALL" ? null : val, page: null },
      { mode: "replace", scroll: false },
    );
  };
  const handleTargetTypeChange = (val: string) => {
    setParams(
      { targetType: val === "ALL" ? null : val, page: null },
      { mode: "replace", scroll: false },
    );
  };

  const [inspectLog, setInspectLog] = useState<PlatformAuditLog | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [verifyResult, setVerifyResult] = useState<PlatformAuditVerifyResult | null>(null);
  const verifyChainMutation = useVerifyPlatformAuditChain();
  const rawPage = getNumber("page", 1) ?? 1;
  const page = Math.max(1, rawPage);
  const rawLimit = getNumber("limit", 10) ?? 10;
  const pageSize = [10, 20, 50].includes(rawLimit) ? rawLimit : 10;

  const handlePageSizeChange = (newSize: number) => {
    setParams(
      { limit: newSize === 10 ? null : newSize, page: null },
      { mode: "replace", scroll: false },
    );
  };

  const searchQuery = (get("q") ?? "").trim();

  const queryParams = useMemo(
    () => ({
      page,
      limit: pageSize,
      ...(searchQuery ? { search: searchQuery } : {}),
      ...(actionFilter !== "ALL" ? { action: actionFilter } : {}),
      ...(targetTypeFilter !== "ALL" ? { targetType: targetTypeFilter } : {}),
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
    }),
    [page, pageSize, searchQuery, actionFilter, targetTypeFilter, startDate, endDate],
  );

  const { data: auditData, isLoading, error } = usePlatformAuditLogs(queryParams);
  const filteredLogs = auditData?.items ?? [];
  const totalItems = auditData?.total ?? filteredLogs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedLogs = filteredLogs;

  const handleVerifyChain = async () => {
    try {
      const result = await verifyChainMutation.mutateAsync();
      setVerifyResult(result);
      if (result.verified) {
        toast.success(`Hash chain verified across ${result.totalChecked} platform audit events.`);
      } else {
        toast.error(result.error || "Platform audit hash chain integrity mismatch detected.");
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not verify platform audit hash chain."));
    }
  };

  const handleExportCsv = async () => {
    try {
      setIsExporting(true);
      const blob = await exportPlatformAuditLogs(queryParams);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `platform-audit-logs-${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("Platform audit logs exported to CSV.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to export platform audit logs."));
    } finally {
      setIsExporting(false);
    }
  };

  const tableColumns = useTableColumns<AuditLogColumnId>({
    columns: AUDIT_LOG_COLUMNS,
    tableId: "platform_audit_logs_table",
  });

  const uniqueActions = useMemo(() => {
    const set = new Set<string>();
    for (const log of auditData?.items ?? []) {
      if (log?.action) set.add(log.action);
    }
    return Array.from(set);
  }, [auditData?.items]);

  const uniqueTargetTypes = useMemo(() => {
    const set = new Set<string>(["tenant", "staff", "platform_role", "platform_group", "billing"]);
    for (const log of auditData?.items ?? []) {
      if (log?.targetType) set.add(log.targetType);
    }
    return Array.from(set);
  }, [auditData?.items]);

  const getActionBadge = (action: string) => {
    if (action.startsWith("tenant_support")) {
      return (
        <Badge
          variant="outline"
          className="border-success/40 bg-success/5 text-success font-mono text-xs"
        >
          {action}
        </Badge>
      );
    }
    if (action.startsWith("platform_role")) {
      return (
        <Badge
          variant="outline"
          className="border-warning/40 bg-warning/5 text-warning font-mono text-xs"
        >
          {action}
        </Badge>
      );
    }
    if (action.startsWith("platform_staff")) {
      return (
        <Badge
          variant="outline"
          className="border-primary/40 bg-primary/5 text-primary dark:text-primary font-mono text-xs"
        >
          {action}
        </Badge>
      );
    }
    return (
      <Badge variant="secondary" className="font-mono text-xs">
        {action}
      </Badge>
    );
  };

  function renderCell(colId: AuditLogColumnId, log: PlatformAuditLog) {
    switch (colId) {
      case "timestamp":
        return (
          <div key="timestamp" className="text-muted-foreground text-xs whitespace-nowrap">
            {formatDate(log.createdAt)}
          </div>
        );
      case "actor":
        return (
          <div key="actor">
            <div className="flex flex-col">
              <span className="text-foreground font-semibold">
                {log.staffDisplayName ?? "System"}
              </span>
              <span className="text-muted-foreground font-mono text-xs">
                {log.staffEmail ?? (log.actorStaffId ? log.actorStaffId.slice(0, 8) : "daemon")}
              </span>
            </div>
          </div>
        );
      case "action":
        return <div key="action">{getActionBadge(log.action)}</div>;
      case "target":
        return (
          <div key="target">
            <div className="flex flex-col gap-0.5">
              {log.tenantId && (
                <div className="text-success text-xs font-medium">
                  {log.tenantName
                    ? `${log.tenantName}${log.tenantSlug ? ` (${log.tenantSlug})` : ""}`
                    : `tenant: ${log.tenantId.slice(0, 8)}...`}
                </div>
              )}
              {log.targetType && (
                <div className="text-muted-foreground font-mono text-xs">
                  {log.targetType}:{log.targetId ? log.targetId.slice(0, 8) : ""}
                </div>
              )}
            </div>
          </div>
        );
      case "origin":
        return (
          <div key="origin" className="text-muted-foreground font-mono text-xs">
            {log.ipAddress ?? "—"}
          </div>
        );
      case "payload":
        return (
          <div key="payload" className="text-right">
            {log.metadata ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setInspectLog(log)}
                className="text-muted-foreground hover:text-foreground h-7 gap-1 font-mono text-xs"
              >
                <Code2 className="h-3.5 w-3.5" />
                Inspect
              </Button>
            ) : (
              <span className="text-muted-foreground text-xs">—</span>
            )}
          </div>
        );
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Platform Audit Trail</h1>
          <p className="text-muted-foreground text-xs">
            Immutable compliance record of internal SaaS staff operations and delegated tenant
            sessions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleVerifyChain()}
            disabled={verifyChainMutation.isPending}
            className="h-9 gap-1.5 rounded-xl text-xs"
          >
            <ShieldCheck className="size-3.5" />
            {verifyChainMutation.isPending ? "Verifying…" : "Verify Chain"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleExportCsv()}
            disabled={isExporting}
            className="h-9 gap-1.5 rounded-xl text-xs"
          >
            <Download className="size-3.5" />
            {isExporting ? "Exporting…" : "Export CSV"}
          </Button>
        </div>
      </div>

      {verifyResult && (
        <Alert variant={verifyResult.verified ? "default" : "destructive"} className="rounded-xl">
          <AlertDescription className="text-xs">
            {verifyResult.verified
              ? `Cryptographic SHA-256 hash chain verified across ${verifyResult.totalChecked} platform audit event(s).`
              : verifyResult.error ||
                `Hash chain verification failed at ${verifyResult.brokenAtId}.`}
          </AlertDescription>
        </Alert>
      )}

      {/* Filter and Search Bar */}
      <Card className="border-border/80 rounded-2xl shadow-xs">
        <CardHeader className="pb-4">
          <div className="flex flex-col flex-wrap items-center justify-between gap-3 sm:flex-row">
            <div className="relative w-full min-w-52 sm:flex-1">
              <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                placeholder="Search action, staff email, tenant, target ID…"
                value={searchInput}
                onChange={handleSearchChange}
                className="h-10 rounded-xl pl-9 text-xs"
              />
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <Select value={actionFilter} onValueChange={handleActionChange}>
                <SelectTrigger className="h-10 w-full rounded-xl text-xs sm:w-48">
                  <SelectValue placeholder="Action Type" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="ALL" className="rounded-lg">
                    All Actions
                  </SelectItem>
                  {uniqueActions.map((act) => (
                    <SelectItem key={act} value={act} className="rounded-lg">
                      {act}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={targetTypeFilter} onValueChange={handleTargetTypeChange}>
                <SelectTrigger className="h-10 w-full rounded-xl text-xs sm:w-40">
                  <SelectValue placeholder="Target Type" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="ALL" className="rounded-lg">
                    All Targets
                  </SelectItem>
                  {uniqueTargetTypes.map((tt) => (
                    <SelectItem key={tt} value={tt} className="rounded-lg">
                      {tt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Input
                type="date"
                aria-label="Start date"
                value={startDate}
                onChange={(e) =>
                  setParams(
                    { startDate: e.target.value || null, page: null },
                    { mode: "replace", scroll: false },
                  )
                }
                className="h-10 w-36 rounded-xl text-xs"
              />
              <Input
                type="date"
                aria-label="End date"
                value={endDate}
                onChange={(e) =>
                  setParams(
                    { endDate: e.target.value || null, page: null },
                    { mode: "replace", scroll: false },
                  )
                }
                className="h-10 w-36 rounded-xl text-xs"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-3 p-6">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : error ? (
            <div className="text-destructive p-8 text-center text-sm">
              Failed to load platform audit trail: {getErrorMessage(error)}
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="text-muted-foreground p-12 text-center text-sm">
              No platform audit events matching your filter.
            </div>
          ) : (
            <div>
              <div className="w-full overflow-x-auto">
                <DataTable<PlatformAuditLog>
                  label="audit logs table"
                  tableColumns={tableColumns as UseTableColumnsReturn<string>}
                  rows={paginatedLogs ?? []}
                  getRowId={(log) => String(log.id)}
                  loading={false}
                  emptyState={null}
                  columns={tableColumns.orderedVisibleColumns.map((colId) => {
                    return {
                      id: colId,
                      heading: <>{AUDIT_LOG_COLUMN_LABELS[colId]}</>,
                      className: colId === "payload" ? "text-right" : undefined,
                      cell: (log) => renderCell(colId, log),
                    };
                  })}
                />
              </div>
              <TablePagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={totalItems}
                pageSize={pageSize}
                pageSizeOptions={[10, 20, 50]}
                onPageSizeChange={handlePageSizeChange}
                onPageChange={(p) =>
                  setParam("page", p <= 1 ? null : p, { mode: "replace", scroll: false })
                }
                itemLabel="audit logs"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* JSON Payload Inspection Modal */}
      <Dialog open={Boolean(inspectLog)} onOpenChange={(open) => !open && setInspectLog(null)}>
        <DialogContent className="border-border/80 rounded-2xl shadow-xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-mono text-sm">
              <Code2 className="text-primary dark:text-primary size-4" />
              Audit Payload &bull; {inspectLog?.action}
            </DialogTitle>
            <DialogDescription className="font-mono text-xs">
              Event ID: {inspectLog?.id} &bull; Request: {inspectLog?.requestId ?? "N/A"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="bg-muted/40 max-h-80 overflow-x-auto rounded-xl border p-3 font-mono text-xs">
              <pre className="text-foreground text-xs leading-relaxed">
                {JSON.stringify(inspectLog?.metadata ?? {}, null, 2)}
              </pre>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
