"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Archive,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Database,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Wrench,
} from "lucide-react";

import { EmptyState } from "@/components/molecules/empty-state";
import { FilterBar } from "@/components/molecules/filter-bar";
import { TablePagination } from "@/components/molecules/table-pagination";
import { DataTable } from "@/components/organisms/data-table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { getErrorMessage } from "@/lib/api/errors";
import { formatBytes, formatDate } from "@/lib/format";
import {
  useDebouncedCallback,
  useSearchQueryParams,
  useTableColumns,
  type UseTableColumnsReturn,
} from "@/lib/hooks";

import { hasPlatformPermission, PLATFORM_PERMISSION_KEYS } from "../permissions";
import {
  useCancelTenantDbOperation,
  useExecuteTenantDatabaseOperation,
  usePlatformMe,
  useTenantDatabases,
  useTenantDbOperation,
  useTenantDbOperations,
} from "../queries";
import type {
  ExecuteTenantDatabaseOperationInput,
  ListTenantDatabasesQuery,
  TenantDatabaseItem,
} from "../schemas";
import { DATABASE_COLUMNS, type DatabaseColumnId } from "./database-operations-table.columns";

export function DatabaseOperationsTable() {
  const { data: me } = usePlatformMe();
  const canManageTenants = hasPlatformPermission(me, PLATFORM_PERMISSION_KEYS.TENANTS_MANAGE);
  const canOperateDb = hasPlatformPermission(me, [
    PLATFORM_PERMISSION_KEYS.DATABASE_OPERATE,
    PLATFORM_PERMISSION_KEYS.TENANTS_MANAGE,
  ]);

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

  const strategyFilter = (get("strategy") ?? "ALL") as "shared" | "dedicated" | "ALL";
  const provisioningStatusFilter = get("provisioningStatus") ?? "ALL";
  const migrationStatusFilter = get("migrationStatus") ?? "ALL";
  const healthStatusFilter = get("healthStatus") ?? "ALL";

  const rawPage = getNumber("page", 1) ?? 1;
  const page = Math.max(1, rawPage);
  const rawLimit = getNumber("limit", 20) ?? 20;
  const pageSize = [10, 20, 50].includes(rawLimit) ? rawLimit : 20;

  const [selectedTenant, setSelectedTenant] = useState<TenantDatabaseItem | null>(null);
  const [operationModalOpen, setOperationModalOpen] = useState(false);
  const [opAction, setOpAction] =
    useState<ExecuteTenantDatabaseOperationInput["action"]>("HEALTH_CHECK");
  const [opReason, setOpReason] = useState("");
  const [opTargetVersion, setOpTargetVersion] = useState("");
  const [opMaintenanceWindow, setOpMaintenanceWindow] = useState("");
  const [opCustomDbName, setOpCustomDbName] = useState("");
  const [opPoolLimit, setOpPoolLimit] = useState(10);
  const [opBackupConfirmed, setOpBackupConfirmed] = useState(false);
  const [opError, setOpError] = useState<string | null>(null);
  const [opSuccessMessage, setOpSuccessMessage] = useState<string | null>(null);
  const [activeOpId, setActiveOpId] = useState<string | null>(null);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyTenant, setHistoryTenant] = useState<TenantDatabaseItem | null>(null);

  const { data: activeOp } = useTenantDbOperation(activeOpId);
  const { data: tenantOps, isLoading: loadingOps } = useTenantDbOperations(historyTenant?.id);
  const cancelOpMutation = useCancelTenantDbOperation();

  const tableColumns = useTableColumns<DatabaseColumnId>({
    columns: DATABASE_COLUMNS,
    tableId: "platform_database_operations_table",
  });

  const queryFilters = useMemo(() => {
    return {
      page,
      limit: pageSize,
      search: searchInput.trim() || undefined,
      strategy: strategyFilter !== "ALL" ? strategyFilter : undefined,
      provisioningStatus:
        provisioningStatusFilter !== "ALL"
          ? (provisioningStatusFilter as ListTenantDatabasesQuery["provisioningStatus"])
          : undefined,
      migrationStatus:
        migrationStatusFilter !== "ALL"
          ? (migrationStatusFilter as ListTenantDatabasesQuery["migrationStatus"])
          : undefined,
      healthStatus:
        healthStatusFilter !== "ALL"
          ? (healthStatusFilter as ListTenantDatabasesQuery["healthStatus"])
          : undefined,
    };
  }, [
    page,
    pageSize,
    searchInput,
    strategyFilter,
    provisioningStatusFilter,
    migrationStatusFilter,
    healthStatusFilter,
  ]);

  const { data, isLoading, isFetching, isError, refetch } = useTenantDatabases(queryFilters);
  const executeMutation = useExecuteTenantDatabaseOperation();

  const totalItems = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);

  const openOperationModal = (
    tenant: TenantDatabaseItem,
    defaultAction: ExecuteTenantDatabaseOperationInput["action"] = "HEALTH_CHECK",
  ) => {
    setSelectedTenant(tenant);
    setOpAction(defaultAction);
    setOpReason("");
    setOpTargetVersion(tenant?.schemaVersion || "1.0.0");
    setOpMaintenanceWindow(tenant?.maintenanceWindow || "");
    setOpCustomDbName("");
    setOpPoolLimit(10);
    setOpBackupConfirmed(false);
    setOpError(null);
    setOpSuccessMessage(null);
    setActiveOpId(null);
    setOperationModalOpen(true);
  };

  const handleSubmitOperation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenant) return;
    if (!opReason || opReason.trim().length < 5) {
      setOpError("Reason must be at least 5 characters long for operator audit logging.");
      return;
    }
    if ((opAction === "ROLLBACK" || opAction === "RESTORE") && !opBackupConfirmed) {
      setOpError("You must explicitly verify and confirm that a backup snapshot exists.");
      return;
    }

    setOpError(null);
    try {
      const payload: ExecuteTenantDatabaseOperationInput = {
        action: opAction,
        reason: opReason.trim(),
        targetVersion: opTargetVersion.trim() || undefined,
        maintenanceWindow: opMaintenanceWindow.trim() || undefined,
        backupConfirmed: opBackupConfirmed,
        poolLimit: opAction === "MIGRATE" ? opPoolLimit : undefined,
        customDatabaseName:
          opAction === "MIGRATE" && opCustomDbName.trim() ? opCustomDbName.trim() : undefined,
      };

      const result = await executeMutation.mutateAsync({
        tenantId: selectedTenant.id,
        input: payload,
      });

      const opId = (result as Record<string, unknown>)?.operationId as string | undefined;
      if (opId) {
        setActiveOpId(opId);
        setOpSuccessMessage(
          `Operation ${opAction} enqueued successfully. Monitoring live execution...`,
        );
      } else {
        setOpSuccessMessage(
          `Operation ${opAction} executed successfully for ${selectedTenant.name}.`,
        );
        setTimeout(() => {
          setOperationModalOpen(false);
          setOpSuccessMessage(null);
          setActiveOpId(null);
        }, 1500);
      }
    } catch (err) {
      setOpError(getErrorMessage(err));
    }
  };

  const renderHealthBadge = (health: TenantDatabaseItem["health"]) => {
    const status = health?.status ?? "UNKNOWN";
    if (status === "HEALTHY") {
      return (
        <Badge
          variant="outline"
          className="border-success/30 bg-success/10 text-success gap-1 font-mono text-xs"
        >
          <CheckCircle2 className="h-3 w-3" />
          HEALTHY{" "}
          {health?.latencyMs !== null && health?.latencyMs !== undefined
            ? `(${health.latencyMs}ms)`
            : ""}
        </Badge>
      );
    }
    if (status === "UNHEALTHY") {
      return (
        <Badge variant="destructive" className="gap-1 font-mono text-xs">
          <AlertCircle className="h-3 w-3" />
          UNHEALTHY
        </Badge>
      );
    }
    return (
      <Badge variant="secondary" className="text-muted-foreground gap-1 font-mono text-xs">
        UNKNOWN
      </Badge>
    );
  };

  const renderProvisioningBadge = (status: TenantDatabaseItem["provisioningStatus"]) => {
    switch (status) {
      case "ACTIVE":
        return (
          <Badge variant="outline" className="border-success/30 bg-success/10 text-success">
            ACTIVE
          </Badge>
        );
      case "PROVISIONING":
      case "PENDING":
        return (
          <Badge variant="secondary" className="border-warning/30 bg-warning/10 text-warning">
            {status}
          </Badge>
        );
      case "FAILED":
        return <Badge variant="destructive">FAILED</Badge>;
      case "SUSPENDED":
        return (
          <Badge variant="outline" className="border-destructive/30 text-destructive">
            SUSPENDED
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const renderCell = (colId: DatabaseColumnId, item: TenantDatabaseItem) => {
    switch (colId) {
      case "workspace":
        return (
          <div key="workspace">
            <div className="text-foreground font-semibold">{item.name}</div>
            <div className="text-muted-foreground font-mono text-xs">
              {item.slug} {item.tenantCode ? `• [${item.tenantCode}]` : ""}
            </div>
          </div>
        );
      case "strategy":
        return (
          <div key="strategy">
            {item.strategy === "dedicated" ? (
              <Badge
                variant="outline"
                className="border-primary/30 bg-primary/10 text-primary font-mono"
              >
                DEDICATED
              </Badge>
            ) : (
              <Badge variant="secondary" className="font-mono">
                SHARED
              </Badge>
            )}
            <div className="text-muted-foreground mt-0.5 font-mono text-xs">
              {item.databaseName}
            </div>
          </div>
        );
      case "provisioning":
        return (
          <div key="provisioning">
            {renderProvisioningBadge(item.provisioningStatus)}
            {item.provisioningError && (
              <div className="text-destructive mt-0.5 max-w-45 truncate text-xs">
                {item.provisioningError}
              </div>
            )}
          </div>
        );
      case "region":
        return (
          <div key="region" className="font-mono text-xs">
            {item.region}
          </div>
        );
      case "schemaVersion":
        return (
          <div key="schemaVersion">
            <div className="flex flex-col items-start gap-1">
              <Badge variant="outline" className="font-mono text-xs">
                v{item.schemaVersion}
              </Badge>
              {item.strategy === "dedicated" &&
                (item.isOutdated || item.migrationStatus !== "UP_TO_DATE") && (
                  <Badge variant="destructive" className="gap-1 px-1.5 py-0 font-mono text-xs">
                    <AlertTriangle className="h-2.5 w-2.5" />
                    OUTDATED (503)
                  </Badge>
                )}
            </div>
          </div>
        );
      case "health":
        return (
          <div key="health">
            {renderHealthBadge(item.health)}
            {item.health?.lastCheckedAt && (
              <div className="text-muted-foreground mt-0.5 text-xs">
                {formatDate(item.health.lastCheckedAt)}
              </div>
            )}
          </div>
        );
      case "migration":
        return (
          <div key="migration">
            <Badge
              variant={
                item.migrationStatus === "UP_TO_DATE"
                  ? "outline"
                  : item.migrationStatus === "FAILED"
                    ? "destructive"
                    : "secondary"
              }
              className="font-mono text-xs"
            >
              {item.migrationStatus}
            </Badge>
            {item.lastMigrationAt && (
              <div className="text-muted-foreground mt-0.5 text-xs">
                {formatDate(item.lastMigrationAt)}
              </div>
            )}
            {item.lastBackupAt && (
              <div className="text-muted-foreground mt-1 flex items-center gap-1 font-mono text-xs">
                <Archive className="text-info h-3 w-3" />
                Snapshot: {formatDate(item.lastBackupAt)}
                {item.lastBackupSize ? ` (${formatBytes(item.lastBackupSize)})` : ""}
              </div>
            )}
          </div>
        );
      case "actions":
        if (!canOperateDb) {
          return (
            <div key="actions" className="text-right">
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5"
                onClick={() => {
                  setHistoryTenant(item);
                  setHistoryModalOpen(true);
                }}
              >
                <Clock className="text-primary h-3.5 w-3.5" />
                Timeline
              </Button>
            </div>
          );
        }
        return (
          <div key="actions" className="text-right">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1">
                  <Wrench className="h-3.5 w-3.5" />
                  Operate
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Database Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => openOperationModal(item, "HEALTH_CHECK")}
                  className="cursor-pointer gap-2"
                >
                  <Activity className="text-success h-4 w-4" />
                  Run Health Check
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => openOperationModal(item, "BACKUP")}
                  className="cursor-pointer gap-2"
                >
                  <Archive className="text-info h-4 w-4" />
                  Create Backup Snapshot
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => openOperationModal(item, "VERIFY")}
                  className="cursor-pointer gap-2"
                >
                  <CheckCircle2 className="text-info h-4 w-4" />
                  Verify Table Counts & IDs
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    setHistoryTenant(item);
                    setHistoryModalOpen(true);
                  }}
                  className="text-primary cursor-pointer gap-2"
                >
                  <Clock className="text-primary h-4 w-4" />
                  Operations Timeline
                </DropdownMenuItem>

                {canManageTenants && (
                  <>
                    <DropdownMenuSeparator />
                    {item.strategy === "shared" ? (
                      <DropdownMenuItem
                        onClick={() => openOperationModal(item, "MIGRATE")}
                        className="text-primary cursor-pointer gap-2 font-medium"
                      >
                        <ArrowRightLeft className="h-4 w-4" />
                        Migrate to Dedicated
                      </DropdownMenuItem>
                    ) : (
                      <>
                        <DropdownMenuItem
                          onClick={() => openOperationModal(item, "MIGRATE")}
                          className="cursor-pointer gap-2 font-medium"
                        >
                          <PlayCircle className="h-4 w-4" />
                          Apply Target Version
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => openOperationModal(item, "ROLLBACK")}
                          className="text-destructive focus:text-destructive cursor-pointer gap-2"
                        >
                          <RotateCcw className="h-4 w-4" />
                          Rollback to Shared
                        </DropdownMenuItem>
                      </>
                    )}

                    {item.provisioningStatus === "FAILED" && (
                      <DropdownMenuItem
                        onClick={() => openOperationModal(item, "RETRY_PROVISIONING")}
                        className="text-warning cursor-pointer gap-2"
                      >
                        <RefreshCw className="h-4 w-4" />
                        Retry Provisioning
                      </DropdownMenuItem>
                    )}
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
    }
  };

  return (
    <Card className="border-border/60 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-xl leading-none font-bold">
              <Database className="text-primary h-5 w-5" />
              Tenant Database Operations
            </h1>
            <CardDescription className="text-muted-foreground text-sm">
              Monitor tenant schema versioning, database placement strategies, health checks &
              migration concurrency.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
              className="gap-1"
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <FilterBar
          label="Database operations filters"
          className="mt-4 border-0 bg-transparent p-0 shadow-none"
          onResetFilters={() => {
            setSearchInput("");
            setParams(
              {
                q: null,
                strategy: null,
                provisioningStatus: null,
                migrationStatus: null,
                healthStatus: null,
                page: null,
              },
              { mode: "replace", scroll: false },
            );
          }}
          filters={[
            {
              id: "search",
              label: "Search",
              priority: "always",
              active: Boolean(searchInput.trim()),
              render: (
                <div className="relative">
                  <Search className="text-muted-foreground absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2" />
                  <Input
                    placeholder="Filter by name or slug..."
                    value={searchInput}
                    onChange={handleSearchChange}
                    className="h-9 rounded-xl pl-8"
                  />
                </div>
              ),
            },
            {
              id: "strategy",
              label: "Strategy",
              priority: "primary",
              active: strategyFilter !== "ALL",
              render: (
                <Select
                  value={strategyFilter}
                  onValueChange={(val) =>
                    setParams(
                      { strategy: val === "ALL" ? null : val, page: null },
                      { mode: "replace", scroll: false },
                    )
                  }
                >
                  <SelectTrigger className="h-9 w-full rounded-xl md:w-44">
                    <SelectValue placeholder="Strategy" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Strategies</SelectItem>
                    <SelectItem value="shared">Shared Pool</SelectItem>
                    <SelectItem value="dedicated">Dedicated Database</SelectItem>
                  </SelectContent>
                </Select>
              ),
            },
            {
              id: "provisioning",
              label: "Provisioning",
              priority: "secondary",
              active: provisioningStatusFilter !== "ALL",
              render: (
                <Select
                  value={provisioningStatusFilter}
                  onValueChange={(val) =>
                    setParams(
                      { provisioningStatus: val === "ALL" ? null : val, page: null },
                      { mode: "replace", scroll: false },
                    )
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Provisioning" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Statuses</SelectItem>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="PROVISIONING">Provisioning</SelectItem>
                    <SelectItem value="FAILED">Failed</SelectItem>
                    <SelectItem value="SUSPENDED">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              ),
            },
            {
              id: "migration",
              label: "Migration",
              priority: "secondary",
              active: migrationStatusFilter !== "ALL",
              render: (
                <Select
                  value={migrationStatusFilter}
                  onValueChange={(val) =>
                    setParams(
                      { migrationStatus: val === "ALL" ? null : val, page: null },
                      { mode: "replace", scroll: false },
                    )
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Migration" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Migrations</SelectItem>
                    <SelectItem value="UP_TO_DATE">Up to Date</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="MIGRATING">Migrating</SelectItem>
                    <SelectItem value="FAILED">Failed</SelectItem>
                  </SelectContent>
                </Select>
              ),
            },
            {
              id: "health",
              label: "Health",
              priority: "secondary",
              active: healthStatusFilter !== "ALL",
              render: (
                <Select
                  value={healthStatusFilter}
                  onValueChange={(val) =>
                    setParams(
                      { healthStatus: val === "ALL" ? null : val, page: null },
                      { mode: "replace", scroll: false },
                    )
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Health" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Health States</SelectItem>
                    <SelectItem value="HEALTHY">Healthy</SelectItem>
                    <SelectItem value="UNHEALTHY">Unhealthy</SelectItem>
                    <SelectItem value="UNKNOWN">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              ),
            },
          ]}
        />
      </CardHeader>

      <CardContent>
        {isError && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Failed to load tenant database operations registry. Please check your network and
              permissions.
            </AlertDescription>
          </Alert>
        )}

        <div className="rounded-md border">
          <DataTable<TenantDatabaseItem>
            label="database operations table"
            tableColumns={tableColumns as UseTableColumnsReturn<string>}
            rows={data?.items ?? []}
            getRowId={(item) => String(item.id)}
            loading={isLoading}
            emptyState={
              <EmptyState
                title="No matching records"
                description="No tenant databases match the active filters."
              />
            }
            columns={tableColumns.orderedVisibleColumns.map((colId) => {
              return {
                id: colId,
                heading: <>{DATABASE_COLUMNS.find((c) => c.id === colId)?.label ?? colId}</>,
                className: colId === "actions" ? "text-right" : undefined,
                cell: (item) => renderCell(colId, item),
              };
            })}
          />
        </div>

        <div className="mt-4">
          <TablePagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 50]}
            onPageSizeChange={(sz) =>
              setParams(
                { limit: sz === 20 ? null : sz, page: null },
                { mode: "replace", scroll: false },
              )
            }
            onPageChange={(p) =>
              setParam("page", p <= 1 ? null : p, { mode: "replace", scroll: false })
            }
            itemLabel="databases"
          />
        </div>
      </CardContent>

      {/* Database Operation Execution Dialog */}
      <Dialog open={operationModalOpen} onOpenChange={setOperationModalOpen}>
        <DialogContent className="max-w-lg">
          <form onSubmit={handleSubmitOperation}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <SlidersHorizontal className="text-primary h-5 w-5" />
                Execute Database Operation
              </DialogTitle>
              <DialogDescription>
                Target Workspace:{" "}
                <span className="text-foreground font-semibold">
                  {selectedTenant?.name} ({selectedTenant?.slug})
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {opError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{opError}</AlertDescription>
                </Alert>
              )}

              {opSuccessMessage && (
                <Alert className="border-success/30 bg-success/10 text-success">
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertDescription>{opSuccessMessage}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="opAction">Operation Action</Label>
                <Select
                  value={opAction}
                  onValueChange={(val) =>
                    setOpAction(val as ExecuteTenantDatabaseOperationInput["action"])
                  }
                >
                  <SelectTrigger id="opAction">
                    <SelectValue placeholder="Select action" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HEALTH_CHECK">HEALTH_CHECK (Ping DB & Latency)</SelectItem>
                    <SelectItem value="MIGRATE">
                      MIGRATE (Dedicated / Target Schema Version)
                    </SelectItem>
                    <SelectItem value="BACKUP">BACKUP (Create Point-in-time Snapshot)</SelectItem>
                    <SelectItem value="RESTORE">RESTORE (Restore from Snapshot)</SelectItem>
                    <SelectItem value="ROLLBACK">ROLLBACK (Dedicated to Shared Pool)</SelectItem>
                    <SelectItem value="RETRY_PROVISIONING">
                      RETRY_PROVISIONING (Retry Failed Setup)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {(opAction === "MIGRATE" || opAction === "RESTORE") && (
                <div className="space-y-2">
                  <Label htmlFor="targetVersion">Target Schema Version (Semver)</Label>
                  <Input
                    id="targetVersion"
                    placeholder="e.g. 1.2.0"
                    value={opTargetVersion}
                    onChange={(e) => setOpTargetVersion(e.target.value)}
                  />
                </div>
              )}

              {opAction === "MIGRATE" && selectedTenant?.strategy === "shared" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="customDbName">Custom Database Name (Optional)</Label>
                    <Input
                      id="customDbName"
                      placeholder={`tenant_${selectedTenant?.slug?.replace(/-/g, "_")}`}
                      value={opCustomDbName}
                      onChange={(e) => setOpCustomDbName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="poolLimit">Dedicated Connection Pool Limit</Label>
                    <Input
                      id="poolLimit"
                      type="number"
                      min={1}
                      max={50}
                      value={opPoolLimit}
                      onChange={(e) => setOpPoolLimit(Number(e.target.value))}
                    />
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label htmlFor="maintenanceWindow">Maintenance Window (Optional)</Label>
                <Input
                  id="maintenanceWindow"
                  placeholder="e.g. 2026-11-10T02:00:00Z - 04:00:00Z"
                  value={opMaintenanceWindow}
                  onChange={(e) => setOpMaintenanceWindow(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="opReason">
                  Operational Justification / Reason <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="opReason"
                  placeholder="State the technical reason and ticket/incident reference (min 5 characters)..."
                  value={opReason}
                  onChange={(e) => setOpReason(e.target.value)}
                  rows={3}
                />
              </div>

              {(opAction === "ROLLBACK" || opAction === "RESTORE") && (
                <div className="border-warning/30 bg-warning/10 rounded-md border p-3">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="text-warning mt-0.5 h-5 w-5" />
                    <div className="space-y-1">
                      <p className="text-warning dark:text-warning text-sm font-semibold">
                        Destructive / High-Impact Operation Guard
                      </p>
                      <p className="text-muted-foreground text-xs">
                        This operation alters database schema topology. A confirmed backup snapshot
                        is mandatory.
                      </p>
                      <div className="flex items-center space-x-2 pt-2">
                        <Checkbox
                          id="backupConfirmed"
                          checked={opBackupConfirmed}
                          onCheckedChange={(c) => setOpBackupConfirmed(Boolean(c))}
                        />
                        <label
                          htmlFor="backupConfirmed"
                          className="text-foreground cursor-pointer text-xs font-medium"
                        >
                          I verify and confirm that a backup snapshot exists for this tenant.
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {activeOp && (
                <div className="border-primary/30 bg-primary/5 space-y-3 rounded-md border p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-primary dark:text-primary font-semibold">
                      Live Job: {activeOp.kind}
                    </span>
                    <Badge
                      variant={
                        activeOp.status === "SUCCEEDED"
                          ? "outline"
                          : activeOp.status === "FAILED"
                            ? "destructive"
                            : "secondary"
                      }
                      className="font-mono text-xs"
                    >
                      {activeOp.status}
                    </Badge>
                  </div>
                  <Progress
                    value={
                      activeOp.progress?.percent ?? (activeOp.status === "SUCCEEDED" ? 100 : 25)
                    }
                  />
                  <div className="text-muted-foreground flex justify-between font-mono text-xs">
                    <span>Step: {activeOp.progress?.currentStep ?? activeOp.status}</span>
                    <span>{activeOp.progress?.percent ?? 0}%</span>
                  </div>
                  {activeOp.error && <p className="text-destructive text-xs">{activeOp.error}</p>}
                </div>
              )}
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setOperationModalOpen(false);
                  setActiveOpId(null);
                }}
                disabled={executeMutation.isPending}
              >
                {activeOp?.status === "SUCCEEDED" ? "Done" : "Cancel"}
              </Button>
              {(!activeOp || activeOp.status === "FAILED") && (
                <Button
                  type="submit"
                  disabled={executeMutation.isPending}
                  variant={opAction === "ROLLBACK" ? "destructive" : "default"}
                >
                  {executeMutation.isPending ? "Submitting..." : `Execute ${opAction}`}
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Operations Timeline Dialog */}
      <Dialog open={historyModalOpen} onOpenChange={setHistoryModalOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="text-primary h-5 w-5" />
              Database Operations Timeline
            </DialogTitle>
            <DialogDescription>
              Audit trail and real-time execution status for{" "}
              <span className="text-foreground font-semibold">
                {historyTenant?.name} ({historyTenant?.slug})
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {loadingOps ? (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : !tenantOps || tenantOps.length === 0 ? (
              <div className="text-muted-foreground py-8 text-center text-sm">
                No database operations recorded yet for this workspace.
              </div>
            ) : (
              <div className="space-y-3">
                {tenantOps.map((op) => (
                  <div
                    key={op.id}
                    className="bg-card text-card-foreground space-y-2 rounded-lg border p-3.5 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-mono text-xs font-semibold">
                          {op.kind}
                        </Badge>
                        <Badge
                          variant={
                            op.status === "SUCCEEDED"
                              ? "outline"
                              : op.status === "FAILED"
                                ? "destructive"
                                : "secondary"
                          }
                          className="font-mono text-xs"
                        >
                          {op.status}
                        </Badge>
                      </div>
                      <span className="text-muted-foreground font-mono text-xs">
                        {formatDate(op.createdAt)}
                      </span>
                    </div>

                    <p className="text-muted-foreground text-xs">{op.reason}</p>

                    {op.status === "RUNNING" && (
                      <div className="space-y-1 pt-1">
                        <Progress value={op.progress?.percent ?? 50} />
                        <div className="text-muted-foreground flex justify-between font-mono text-xs">
                          <span>{op.progress?.currentStep ?? "In Progress"}</span>
                          <span>{op.progress?.percent ?? 0}%</span>
                        </div>
                      </div>
                    )}

                    {op.error && (
                      <div className="bg-destructive/10 text-destructive rounded p-2 text-xs">
                        {op.error}
                      </div>
                    )}

                    <div className="text-muted-foreground flex items-center justify-between border-t pt-1 text-xs">
                      <span>ID: {op.id.slice(0, 8)}...</span>
                      {canOperateDb && op.status === "QUEUED" && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-7 text-xs"
                            onClick={() => cancelOpMutation.mutate({ operationId: op.id })}
                            disabled={cancelOpMutation.isPending}
                          >
                            Cancel
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setHistoryModalOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
