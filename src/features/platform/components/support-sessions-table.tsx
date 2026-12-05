"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Clock, ExternalLink, LifeBuoy, Radio, ShieldCheck, StopCircle, Timer } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { ColumnConfigDropdown } from "@/components/molecules/column-config-dropdown";
import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { TablePagination } from "@/components/molecules/table-pagination";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PLATFORM_ROUTES } from "@/config/routes";
import { getErrorMessage } from "@/lib/api/errors";
import { formatDate } from "@/lib/format";
import { useSearchQueryParams, useTableColumns, type TableColumnDef } from "@/lib/hooks";

import { enterSupportWorkspace } from "../api";
import { PLATFORM_PERMISSION_KEYS } from "../permissions";
import { useEndSupportSession, useSupportSessions } from "../queries";
import { type PlatformSupportSession } from "../schemas";
import { PlatformPermissionGate } from "./platform-permission-gate";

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
        isExpired ? "text-destructive" : "font-semibold text-emerald-500"
      }`}
    >
      <Timer className="h-3 w-3" />
      {timeLeft}
    </span>
  );
}

type SupportSessionColumnId =
  "session" | "tenant" | "impersonated" | "reason" | "status" | "started" | "actions";

const SUPPORT_SESSION_COLUMNS: TableColumnDef<SupportSessionColumnId>[] = [
  { id: "session", label: "Session ID / Operator", canHide: false, defaultVisible: true },
  { id: "tenant", label: "Customer Tenant", canHide: true, defaultVisible: true },
  { id: "impersonated", label: "Impersonated Member", canHide: true, defaultVisible: true },
  { id: "reason", label: "Stated Justification", canHide: true, defaultVisible: true },
  { id: "status", label: "Status & Window", canHide: true, defaultVisible: true },
  { id: "started", label: "Started", canHide: true, defaultVisible: true },
  { id: "actions", label: "Action", canHide: false, defaultVisible: true },
];

const SUPPORT_SESSION_COLUMN_LABELS: Record<SupportSessionColumnId, string> = {
  session: "Session ID / Operator",
  tenant: "Customer Tenant",
  impersonated: "Impersonated Member",
  reason: "Stated Justification",
  status: "Status & Window",
  started: "Started",
  actions: "Action",
};

/** Renders the support sessions table component. */
export function SupportSessionsTable() {
  const [modalState, setModalState] = useState<{
    type: "terminate" | null;
    session: PlatformSupportSession | null;
  }>({
    type: null,
    session: null,
  });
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

  const totalPages = Math.max(1, Math.ceil(sessions.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedSessions = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sessions.slice(start, start + pageSize);
  }, [sessions, safePage, pageSize]);

  const tableColumns = useTableColumns<SupportSessionColumnId>({
    columns: SUPPORT_SESSION_COLUMNS,
    tableId: "platform_support_sessions_table",
  });

  function renderCell(colId: SupportSessionColumnId, session: PlatformSupportSession) {
    const isActive = session.status === "ACTIVE";
    switch (colId) {
      case "session":
        return (
          <TableCell key="session">
            <div className="flex flex-col">
              <code className="text-foreground font-mono text-[10px] font-bold">
                {session.id.slice(0, 8)}...
              </code>
              <span className="text-muted-foreground text-[11px]">
                {session.staffDisplayName ?? session.staffEmail ?? session.staffId.slice(0, 8)}
              </span>
            </div>
          </TableCell>
        );
      case "tenant":
        return (
          <TableCell key="tenant">
            <div className="flex flex-col">
              <span className="text-foreground text-xs font-medium">
                {session.tenantName || "Unknown Tenant"}
              </span>
              <span className="text-muted-foreground font-mono text-[11px]">
                {session.tenantSlug ? `/w/${session.tenantSlug}` : session.tenantId.slice(0, 8)}
              </span>
            </div>
          </TableCell>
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
            <TableCell key="impersonated">
              <span className="text-muted-foreground/80 font-mono text-xs italic">
                Workspace-wide
              </span>
            </TableCell>
          );
        }

        return (
          <TableCell key="impersonated">
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-foreground text-xs font-medium">
                  {fullName ||
                    session.targetUserEmail ||
                    (session.targetUserId ? session.targetUserId.slice(0, 8) : "Unknown Member")}
                </span>
                <Badge
                  variant="outline"
                  className="h-4 border-amber-500/30 bg-amber-500/10 px-1 font-mono text-[9px] text-amber-600 dark:text-amber-400"
                >
                  Member
                </Badge>
              </div>
              {session.targetUserEmail && (fullName || session.targetUserFirstName) ? (
                <span className="text-muted-foreground text-[11px]">{session.targetUserEmail}</span>
              ) : null}
            </div>
          </TableCell>
        );
      }
      case "reason":
        return (
          <TableCell key="reason" className="max-w-xs">
            <p className="text-foreground line-clamp-2 text-xs">{session.reason}</p>
          </TableCell>
        );
      case "status":
        return (
          <TableCell key="status">
            {isActive ? (
              <div className="space-y-1">
                <Badge variant="success" className="gap-1 font-mono text-[10px]">
                  <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-500" />
                  ACTIVE
                </Badge>
                <SessionCountdown expiresAt={session.expiresAt} />
              </div>
            ) : session.status === "TERMINATED" ? (
              <Badge
                variant="outline"
                className="border-muted text-muted-foreground font-mono text-[10px]"
              >
                TERMINATED
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="border-destructive/30 text-destructive font-mono text-[10px]"
              >
                EXPIRED
              </Badge>
            )}
          </TableCell>
        );
      case "started":
        return (
          <TableCell key="started" className="text-muted-foreground text-xs">
            {formatDate(session.startedAt)}
          </TableCell>
        );
      case "actions":
        return (
          <TableCell key="actions" className="w-65 min-w-65 pr-4 text-right">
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
                  className="h-7 gap-1 border-emerald-500/30 text-xs text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400"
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
          </TableCell>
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
            className="h-10 gap-2 rounded-xl bg-emerald-600 text-white shadow-xs hover:bg-emerald-700"
          >
            <Link href={PLATFORM_ROUTES.SUPPORT_SESSION_NEW}>
              <LifeBuoy className="size-4" />
              Initiate Support Delegation
            </Link>
          </Button>
        </PlatformPermissionGate>
      </div>

      {/* Security Architecture Principle Alert */}
      <div className="text-foreground flex items-start gap-3 rounded-2xl border border-indigo-500/25 bg-indigo-500/5 p-4 text-xs shadow-xs">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-indigo-500" />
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
            <CardDescription className="font-mono text-xs text-emerald-500 uppercase">
              Active Delegations
            </CardDescription>
            <CardTitle className="flex items-center justify-between text-2xl font-bold tracking-tight text-emerald-500">
              {activeSessions.length}
              <Radio className="size-5 animate-pulse text-emerald-500/60" />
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
            <CardDescription className="font-mono text-xs text-amber-500 uppercase">
              Max Session Window
            </CardDescription>
            <CardTitle className="flex items-center justify-between text-2xl font-bold tracking-tight text-amber-500">
              120 min
              <Clock className="size-5 text-amber-500/60" />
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
          ) : (sessionData?.items ?? []).length === 0 ? (
            <div className="text-muted-foreground p-12 text-center text-sm">
              No support sessions have been initiated yet.
            </div>
          ) : (
            <div>
              <div className="w-full overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="font-mono text-xs uppercase">
                      {tableColumns.orderedVisibleColumns.map((colId) => (
                        <TableHead
                          key={colId}
                          className={
                            colId === "actions" ? "w-65 min-w-65 pr-4 text-right" : undefined
                          }
                        >
                          {colId === "actions" ? (
                            <div className="flex items-center justify-end gap-1">
                              <span className="text-muted-foreground text-xs font-semibold">
                                Actions
                              </span>
                              <ColumnConfigDropdown
                                tableColumns={tableColumns}
                                variant="ghost"
                                size="icon"
                                className="text-muted-foreground hover:text-foreground hover:bg-muted size-8 cursor-pointer"
                                align="end"
                              />
                            </div>
                          ) : (
                            SUPPORT_SESSION_COLUMN_LABELS[colId]
                          )}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedSessions.map((session) => (
                      <TableRow key={session.id} className="text-xs">
                        {tableColumns.orderedVisibleColumns.map((colId) =>
                          renderCell(colId, session),
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <TablePagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={sessions.length}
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
