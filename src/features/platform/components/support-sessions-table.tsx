"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Clock, ExternalLink, LifeBuoy, Radio, ShieldCheck, StopCircle, Timer } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { TablePagination } from "@/components/molecules/table-pagination";
import { DataTable } from "@/components/organisms/data-table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { PLATFORM_ROUTES } from "@/config/routes";
import { getErrorMessage } from "@/lib/api/errors";
import { formatDate } from "@/lib/format";
import { useSearchQueryParams, useTableColumns, type UseTableColumnsReturn } from "@/lib/hooks";

import { enterSupportWorkspace } from "../api";
import { PLATFORM_PERMISSION_KEYS } from "../permissions";
import { useEndSupportSession, useSupportSessions } from "../queries";
import { type PlatformSupportSession } from "../schemas";
import { PlatformPermissionGate } from "./platform-permission-gate";
import {
  SUPPORT_SESSION_COLUMN_LABELS,
  SUPPORT_SESSION_COLUMNS,
  type SupportSessionColumnId,
} from "./support-sessions-table.columns";

function SessionCountdown({ expiresAt }: { expiresAt: string }) {
  const [timeLeft, setTimeLeft] = useState<string>("");

  useEffect(() => {
    const updateCountdown = () => {
      const diff = new Date(expiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft("Expired");
        return;
      }
      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${minutes}m ${seconds}s remaining`);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  const isExpired = timeLeft === "Expired";

  return (
    <span
      className={`flex items-center gap-1 font-mono text-xs ${
        isExpired ? "text-destructive" : "text-success font-semibold"
      }`}
    >
      <Timer className="h-3 w-3" />
      {timeLeft}
    </span>
  );
}

export function SupportSessionsTable() {
  const [modalState, setModalState] = useState<{
    type: "terminate" | null;
    session: PlatformSupportSession | null;
  }>({
    type: null,
    session: null,
  });
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "ENDED" | "EXPIRED">("ALL");
  const { getNumber, setParam, setParams } = useSearchQueryParams();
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

  const { data: sessionData, isLoading, error } = useSupportSessions();

  const sessions = useMemo(() => sessionData?.items ?? [], [sessionData?.items]);
  const activeSessions = useMemo(() => sessions.filter((s) => s?.status === "ACTIVE"), [sessions]);

  const filteredSessions = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    return sessions.filter((s) => {
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (s.staffDisplayName ?? "").toLowerCase().includes(q) ||
        (s.staffEmail ?? "").toLowerCase().includes(q) ||
        (s.tenantName ?? "").toLowerCase().includes(q) ||
        (s.tenantSlug ?? "").toLowerCase().includes(q) ||
        (s.reason ?? "").toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q)
      );
    });
  }, [sessions, searchInput, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedSessions = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredSessions.slice(start, start + pageSize);
  }, [filteredSessions, safePage, pageSize]);

  const tableColumns = useTableColumns<SupportSessionColumnId>({
    columns: SUPPORT_SESSION_COLUMNS,
    tableId: "platform_support_sessions_table",
  });

  function renderCell(colId: SupportSessionColumnId, session: PlatformSupportSession) {
    const isActive = session.status === "ACTIVE";
    switch (colId) {
      case "session":
        return (
          <div key="session">
            <div className="flex flex-col">
              <code className="text-foreground font-mono text-xs font-bold">
                {session.id.slice(0, 8)}...
              </code>
              <span className="text-muted-foreground text-xs">
                {session.staffDisplayName ?? session.staffEmail ?? session.staffId.slice(0, 8)}
              </span>
            </div>
          </div>
        );
      case "tenant":
        return (
          <div key="tenant">
            <div className="flex flex-col">
              <span className="text-foreground text-xs font-medium">
                {session.tenantName || "Unknown Tenant"}
              </span>
              <span className="text-muted-foreground font-mono text-xs">
                {session.tenantSlug ? `/w/${session.tenantSlug}` : session.tenantId.slice(0, 8)}
              </span>
            </div>
          </div>
        );
      case "impersonated": {
        const fullName = [session.targetUserFirstName, session.targetUserLastName]
          .filter(Boolean)
          .join(" ")
          .trim();
        const hasImpersonation =
          session.mode === "AS_MEMBER" || Boolean(session.targetUserId || session.targetMemberId);

        if (!hasImpersonation) {
          return (
            <div key="impersonated">
              <span className="text-muted-foreground/80 font-mono text-xs italic">
                Workspace-wide
              </span>
            </div>
          );
        }

        return (
          <div key="impersonated">
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-foreground text-xs font-medium">
                  {fullName ||
                    session.targetUserEmail ||
                    (session.targetUserId ? session.targetUserId.slice(0, 8) : "Unknown Member")}
                </span>
                <Badge
                  variant="outline"
                  className="border-warning/30 bg-warning/10 text-warning dark:text-warning h-4 px-1 font-mono text-xs"
                >
                  Member
                </Badge>
              </div>
              {session.targetUserEmail && (fullName || session.targetUserFirstName) ? (
                <span className="text-muted-foreground text-xs">{session.targetUserEmail}</span>
              ) : null}
            </div>
          </div>
        );
      }
      case "reason":
        return (
          <div key="reason" className="max-w-xs">
            <p className="text-foreground line-clamp-2 text-xs">{session.reason}</p>
          </div>
        );
      case "status":
        return (
          <div key="status">
            {isActive ? (
              <div className="space-y-1">
                <Badge variant="success" className="gap-1 font-mono text-xs">
                  <span className="bg-success h-1.5 w-1.5 animate-ping rounded-full" />
                  ACTIVE
                </Badge>
                <SessionCountdown expiresAt={session.expiresAt} />
              </div>
            ) : session.status === "TERMINATED" ? (
              <Badge
                variant="outline"
                className="border-muted text-muted-foreground font-mono text-xs"
              >
                TERMINATED
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="border-destructive/30 text-destructive font-mono text-xs"
              >
                EXPIRED
              </Badge>
            )}
          </div>
        );
      case "started":
        return (
          <div key="started" className="text-muted-foreground text-xs">
            {formatDate(session.startedAt)}
          </div>
        );
      case "actions":
        return (
          <div key="actions" className="w-65 min-w-65 pr-4 text-right">
            {isActive && (
              <div className="flex items-center justify-end gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    try {
                      window.location.assign(await enterSupportWorkspace(session.id));
                    } catch (error) {
                      toast.error(getErrorMessage(error, "Could not enter this support session."));
                    }
                  }}
                  className="border-success/30 text-success hover:bg-success/10 dark:text-success h-7 gap-1 text-xs"
                >
                  <ExternalLink className="h-3 w-3" />
                  Access Workspace
                </Button>
                <PlatformPermissionGate
                  permission={PLATFORM_PERMISSION_KEYS.SUPPORT_END}
                  hideInsteadOfBanner
                >
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setModalState({ type: "terminate", session })}
                    className="h-7 gap-1 text-xs"
                  >
                    <StopCircle className="h-3.5 w-3.5" />
                    Terminate
                  </Button>
                </PlatformPermissionGate>
              </div>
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
          <h1 className="text-2xl font-bold tracking-tight">Audited Support Delegation</h1>
          <p className="text-muted-foreground text-xs">
            Zero-standing customer privileges: time-bound, purpose-limited, cryptographic access
            tokens.
          </p>
        </div>
        <PlatformPermissionGate
          permission={PLATFORM_PERMISSION_KEYS.SUPPORT_START}
          hideInsteadOfBanner
        >
          <Button
            asChild
            className="bg-success text-primary-foreground hover:bg-success h-10 gap-2 rounded-xl shadow-xs"
          >
            <Link href={PLATFORM_ROUTES.SUPPORT_SESSION_NEW}>
              <LifeBuoy className="size-4" />
              Initiate Support Delegation
            </Link>
          </Button>
        </PlatformPermissionGate>
      </div>

      {/* Security Architecture Principle Alert */}
      <div className="text-foreground border-primary/25 bg-primary/5 flex items-start gap-3 rounded-2xl border p-4 text-xs shadow-xs">
        <ShieldCheck className="text-primary mt-0.5 size-5 shrink-0" />
        <div className="space-y-1">
          <p className="text-foreground font-semibold">
            Immutable Tenant Isolation &amp; Controlled Access
          </p>
          <p className="text-muted-foreground leading-relaxed">
            Platform operators possess <strong>no automatic or standing access</strong> to customer
            databases. Every cross-tenant operation requires an active record in{" "}
            <code>PlatformSupportSessions</code>. All queries during an active session are tied to
            the operator’s identity in the immutable audit trail.
          </p>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-border/80 rounded-2xl shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="text-success font-mono text-xs uppercase">
              Active Delegations
            </CardDescription>
            <CardTitle className="text-success flex items-center justify-between text-2xl font-bold tracking-tight">
              {activeSessions.length}
              <Radio className="text-success/60 size-5 animate-pulse" />
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-border/80 rounded-2xl shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="font-mono text-xs uppercase">
              Total Sessions Executed
            </CardDescription>
            <CardTitle className="flex items-center justify-between text-2xl font-bold tracking-tight">
              {sessionData?.total ?? 0}
              <LifeBuoy className="text-muted-foreground/60 size-5" />
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-border/80 rounded-2xl shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="text-warning font-mono text-xs uppercase">
              Max Session Window
            </CardDescription>
            <CardTitle className="text-warning flex items-center justify-between text-2xl font-bold tracking-tight">
              120 min
              <Clock className="text-warning/60 size-5" />
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Sessions Table */}
      <Card className="border-border/80 rounded-2xl shadow-xs">
        <CardHeader className="flex flex-col justify-between gap-3 pb-4 sm:flex-row sm:items-center">
          <div>
            <CardTitle className="text-base font-semibold tracking-tight">
              Audit Records of Tenant Support
            </CardTitle>
            <CardDescription className="text-xs">
              Historical log of time-bound access tickets and operator justifications.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label="Search support sessions"
              placeholder="Search operator, workspace, or reason…"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setParam("page", null, { mode: "replace", scroll: false });
              }}
              className="h-9 w-full sm:w-64"
            />
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value as "ALL" | "ACTIVE" | "ENDED" | "EXPIRED");
                setParam("page", null, { mode: "replace", scroll: false });
              }}
            >
              <SelectTrigger aria-label="Filter support sessions by status" className="h-9 w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="ENDED">Ended</SelectItem>
                <SelectItem value="EXPIRED">Expired</SelectItem>
              </SelectContent>
            </Select>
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
              Failed to load support sessions: {getErrorMessage(error)}
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="text-muted-foreground p-12 text-center text-sm">
              No support sessions match your filter.
            </div>
          ) : (
            <div>
              <div className="w-full overflow-x-auto">
                <DataTable<PlatformSupportSession>
                  label="support sessions table"
                  tableColumns={tableColumns as UseTableColumnsReturn<string>}
                  rows={paginatedSessions ?? []}
                  getRowId={(session) => String(session.id)}
                  loading={false}
                  emptyState={null}
                  columns={tableColumns.orderedVisibleColumns.map((colId) => {
                    return {
                      id: colId,
                      heading: SUPPORT_SESSION_COLUMN_LABELS[colId],
                      className: colId === "actions" ? "w-65 min-w-65 pr-4 text-right" : undefined,
                      cell: (session) => renderCell(colId, session),
                    };
                  })}
                />
              </div>
              <TablePagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filteredSessions.length}
                pageSize={pageSize}
                pageSizeOptions={[10, 20, 50]}
                onPageSizeChange={handlePageSizeChange}
                onPageChange={(p) =>
                  setParam("page", p <= 1 ? null : p, { mode: "replace", scroll: false })
                }
                itemLabel="sessions"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Terminate Session Dialog */}
      <TerminateSessionDialog
        session={modalState.type === "terminate" ? modalState.session : null}
        open={modalState.type === "terminate"}
        onOpenChange={(open) =>
          setModalState({
            type: open ? "terminate" : null,
            session: open ? modalState.session : null,
          })
        }
      />
    </div>
  );
}

function TerminateSessionDialog({
  session,
  open,
  onOpenChange,
}: {
  session: PlatformSupportSession | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const { mutateAsync: endSession, isPending } = useEndSupportSession();

  const methods = useForm<{ outcome: string }>({
    defaultValues: {
      outcome: "",
    },
  });

  const onSubmit = async (values: { outcome: string }) => {
    if (!session) return;
    setFormError(null);
    try {
      await endSession({
        sessionId: session.id,
        outcome: values.outcome.trim() || undefined,
      });
      methods.reset();
      onOpenChange(false);
    } catch (err: unknown) {
      setFormError(getErrorMessage(err, "Failed to terminate session"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border/80 rounded-2xl shadow-xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-destructive flex items-center gap-2">
            <StopCircle className="size-5" />
            Terminate Active Support Delegation
          </DialogTitle>
          <DialogDescription className="text-xs">
            Immediately revokes support session {session?.id.slice(0, 8)}... and blocks all
            cross-tenant access.
          </DialogDescription>
        </DialogHeader>

        <FormWrapper methods={methods} onSubmit={onSubmit} className="space-y-4 py-2">
          {formError ? (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          <ControlledInput
            name="outcome"
            label="Optional Outcome Resolution Notes"
            placeholder="e.g. Export job successfully restarted, ticket resolved"
            className="h-10 rounded-xl text-xs"
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-10 rounded-xl"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <SubmitButton
              pending={isPending}
              pendingText="Terminating..."
              size="sm"
              className="h-10 rounded-xl"
              variant="destructive"
            >
              Terminate Immediately
            </SubmitButton>
          </DialogFooter>
        </FormWrapper>
      </DialogContent>
    </Dialog>
  );
}
