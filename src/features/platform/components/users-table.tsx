"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Link2,
  MoreVertical,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";
import { toast } from "sonner";

import { TablePagination } from "@/components/molecules/table-pagination";
import { DataTable } from "@/components/organisms/data-table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getErrorMessage } from "@/lib/api/errors";
import { formatDate } from "@/lib/format";
import {
  useDebouncedCallback,
  useSearchQueryParams,
  useTableColumns,
  type UseTableColumnsReturn,
} from "@/lib/hooks";

import { hasPlatformPermission, PLATFORM_PERMISSION_KEYS } from "../permissions";
import {
  useGeneratePlatformUserActivationLink,
  usePlatformMe,
  usePlatformUsers,
  useUpdatePlatformUserStatus,
} from "../queries";
import type { PlatformUser } from "../schemas";
import { USER_COLUMN_LABELS, USER_COLUMNS, type UserColumnId } from "./users-table.columns";

interface StatusModalState {
  isOpen: boolean;
  user: PlatformUser | null;
  targetStatus: "ACTIVE" | "SUSPENDED" | null;
}

interface ActivationLinkModalState {
  isOpen: boolean;
  user: PlatformUser | null;
  magicLinkUrl: string | null;
  expiresInMinutes: number;
  copied: boolean;
}

/** Renders the platform users table component. */
export function PlatformUsersTable() {
  const { data: me } = usePlatformMe();
  const canSuspend = hasPlatformPermission(me, PLATFORM_PERMISSION_KEYS.USERS_SUSPEND);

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

  const statusFilter = get("status") ?? "ALL";
  const handleStatusChange = (val: string) => {
    setParams(
      { status: val === "ALL" ? null : val, page: null },
      { mode: "replace", scroll: false },
    );
  };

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

  const [statusModal, setStatusModal] = useState<StatusModalState>({
    isOpen: false,
    user: null,
    targetStatus: null,
  });
  const [activationModal, setActivationModal] = useState<ActivationLinkModalState>({
    isOpen: false,
    user: null,
    magicLinkUrl: null,
    expiresInMinutes: 15,
    copied: false,
  });
  const generateActivationLinkMutation = useGeneratePlatformUserActivationLink();

  const handleOpenActivationLink = async (user: PlatformUser) => {
    setActivationModal({
      isOpen: true,
      user,
      magicLinkUrl: null,
      expiresInMinutes: 15,
      copied: false,
    });
    try {
      const res = await generateActivationLinkMutation.mutateAsync({
        userId: String(user.id),
        sendEmail: false,
      });
      setActivationModal({
        isOpen: true,
        user,
        magicLinkUrl: res.magicLinkUrl,
        expiresInMinutes: res.expiresInMinutes,
        copied: false,
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleCopyActivationLink = async () => {
    if (!activationModal.magicLinkUrl) return;
    try {
      await navigator.clipboard.writeText(activationModal.magicLinkUrl);
      setActivationModal((prev) => ({ ...prev, copied: true }));
      toast.success("Activation magic link copied to clipboard");
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const tableColumns = useTableColumns<UserColumnId>({
    columns: USER_COLUMNS,
    tableId: "platform_users_table",
  });

  const queryParams = useMemo(
    () => ({
      page,
      limit: pageSize,
      search: searchInput.trim() || undefined,
      status: statusFilter === "ALL" ? undefined : statusFilter,
    }),
    [page, pageSize, searchInput, statusFilter],
  );

  const { data, isLoading, error } = usePlatformUsers(queryParams);
  const updateStatusMutation = useUpdatePlatformUserStatus();

  const handleConfirmStatusToggle = async () => {
    if (!statusModal.user || !statusModal.targetStatus) return;

    try {
      await updateStatusMutation.mutateAsync({
        userId: statusModal.user.id,
        status: statusModal.targetStatus,
      });
      setStatusModal({ isOpen: false, user: null, targetStatus: null });
    } catch {
      // Handled by mutation error state
    }
  };

  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / pageSize));

  function renderCell(colId: UserColumnId, user: PlatformUser) {
    const isSuspended = user.status === "SUSPENDED";

    switch (colId) {
      case "user":
        return (
          <div key="user">
            <div className="text-foreground font-medium">
              {[user.firstName, user.lastName].filter(Boolean).join(" ") || user.email}
            </div>
            <div className="text-muted-foreground font-mono text-xs">{user.email}</div>
          </div>
        );

      case "status":
        return (
          <div key="status">
            <Badge
              variant={
                user.status === "ACTIVE"
                  ? "default"
                  : user.status === "SUSPENDED"
                    ? "destructive"
                    : "secondary"
              }
              className="text-2xs font-mono tracking-wider uppercase"
            >
              {user.status}
            </Badge>
          </div>
        );

      case "emailVerified":
        return (
          <div key="emailVerified">
            {user.emailVerified ? (
              <span className="text-success dark:text-success inline-flex items-center gap-1 text-xs">
                <CheckCircle2 className="size-3.5" />
                Verified
              </span>
            ) : (
              <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                <Clock className="size-3.5" />
                Unverified
              </span>
            )}
          </div>
        );

      case "lastLogin":
        return (
          <div key="lastLogin" className="text-muted-foreground text-xs">
            {user.lastLoginAt ? formatDate(user.lastLoginAt) : "Never"}
          </div>
        );

      case "createdAt":
        return (
          <div key="createdAt" className="text-muted-foreground text-xs">
            {user.createdAt ? formatDate(user.createdAt) : "—"}
          </div>
        );

      case "actions":
        if (!canSuspend) {
          return (
            <div key="actions" className="text-right">
              <span className="text-muted-foreground font-mono text-xs">Read-Only</span>
            </div>
          );
        }
        return (
          <div key="actions" className="text-right">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  aria-label="Open user actions"
                >
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="text-xs">User Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />

                {!isSuspended && user.status !== "DEACTIVATED" && (
                  <DropdownMenuItem onClick={() => void handleOpenActivationLink(user)}>
                    <Link2 className="mr-2 size-4" />
                    Generate Activation Link
                  </DropdownMenuItem>
                )}

                <DropdownMenuItem
                  className={isSuspended ? "text-success" : "text-destructive"}
                  onClick={() =>
                    setStatusModal({
                      isOpen: true,
                      user,
                      targetStatus: isSuspended ? "ACTIVE" : "SUSPENDED",
                    })
                  }
                >
                  {isSuspended ? (
                    <>
                      <UserCheck className="mr-2 size-4" />
                      Reactivate Account
                    </>
                  ) : (
                    <>
                      <UserX className="mr-2 size-4" />
                      Suspend Account
                    </>
                  )}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
    }
  }

  return (
    <Card className="border-border/60 shadow-xs">
      <CardHeader className="gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-lg leading-none font-semibold">
            <Users className="text-primary size-5" />
            Customer User Accounts
          </h1>
          <CardDescription className="text-sm">
            Inspect customer accounts, login telemetry, verification state, and suspend or
            reactivate access.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Filter bar */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative max-w-sm min-w-50 flex-1">
              <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
              <Input
                placeholder="Search user name or email..."
                value={searchInput}
                onChange={handleSearchChange}
                className="h-9 pl-8 text-xs"
              />
            </div>

            <Select value={statusFilter} onValueChange={handleStatusChange}>
              <SelectTrigger className="h-9 w-40 text-xs">
                <SelectValue placeholder="Filter Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
                <SelectItem value="PENDING_VERIFICATION">Pending Verification</SelectItem>
                <SelectItem value="DEACTIVATED">Deactivated</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {error && (
          <Alert variant="destructive">
            <ShieldAlert className="size-4" />
            <AlertDescription>{getErrorMessage(error)}</AlertDescription>
          </Alert>
        )}

        {/* Table */}
        <div className="border-border/60 overflow-hidden rounded-xl border">
          <DataTable<PlatformUser>
            label="users table"
            tableColumns={tableColumns as UseTableColumnsReturn<string>}
            rows={data?.items ?? []}
            getRowId={(user) => String(user.id)}
            loading={isLoading}
            emptyState={null}
            columns={tableColumns.orderedVisibleColumns.map((colId) => {
              return {
                id: colId,
                heading: USER_COLUMN_LABELS[colId],
                className: colId === "actions" ? "w-28 min-w-28 pr-4 text-right" : undefined,
                cell: (user) => renderCell(colId, user),
              };
            })}
          />
        </div>

        {/* Pagination */}
        {data && (
          <TablePagination
            currentPage={page}
            totalPages={totalPages}
            totalItems={data.total}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 50]}
            onPageSizeChange={handlePageSizeChange}
            onPageChange={(p) =>
              setParam("page", p <= 1 ? null : p, { mode: "replace", scroll: false })
            }
            itemLabel="user accounts"
          />
        )}
      </CardContent>

      {/* Confirmation Modal */}
      <Dialog
        open={statusModal.isOpen}
        onOpenChange={(open) => {
          if (!open) setStatusModal({ isOpen: false, user: null, targetStatus: null });
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {statusModal.targetStatus === "SUSPENDED"
                ? "Suspend User Account"
                : "Reactivate User Account"}
            </DialogTitle>
            <DialogDescription>
              {statusModal.targetStatus === "SUSPENDED" ? (
                <>
                  Are you sure you want to suspend access for{" "}
                  <strong>
                    {[statusModal.user?.firstName, statusModal.user?.lastName]
                      .filter(Boolean)
                      .join(" ") || statusModal.user?.email}
                  </strong>{" "}
                  ({statusModal.user?.email})? They will be immediately logged out and unable to
                  access any associated tenants.
                </>
              ) : (
                <>
                  Reactivate access for{" "}
                  <strong>
                    {[statusModal.user?.firstName, statusModal.user?.lastName]
                      .filter(Boolean)
                      .join(" ") || statusModal.user?.email}
                  </strong>{" "}
                  ({statusModal.user?.email})? They will regain access to their tenant memberships.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {updateStatusMutation.isError && (
            <Alert variant="destructive">
              <ShieldAlert className="size-4" />
              <AlertDescription>{getErrorMessage(updateStatusMutation.error)}</AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setStatusModal({ isOpen: false, user: null, targetStatus: null })}
              disabled={updateStatusMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant={statusModal.targetStatus === "SUSPENDED" ? "destructive" : "default"}
              onClick={handleConfirmStatusToggle}
              disabled={updateStatusMutation.isPending}
            >
              {updateStatusMutation.isPending
                ? "Updating..."
                : statusModal.targetStatus === "SUSPENDED"
                  ? "Suspend Account"
                  : "Reactivate Account"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Activation Magic Link Modal */}
      <Dialog
        open={activationModal.isOpen}
        onOpenChange={(open) => {
          if (!open) {
            setActivationModal({
              isOpen: false,
              user: null,
              magicLinkUrl: null,
              expiresInMinutes: 15,
              copied: false,
            });
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Link2 className="text-primary size-5" />
              User Activation Magic Link
            </DialogTitle>
            <DialogDescription>
              Share this single-use link directly with{" "}
              <strong>{activationModal.user?.email}</strong> if automated email delivery failed.
              Opening it activates/verifies their account and signs them in (expires in{" "}
              {activationModal.expiresInMinutes} minutes).
            </DialogDescription>
          </DialogHeader>

          {generateActivationLinkMutation.isPending ? (
            <p className="text-muted-foreground py-4 text-sm">Generating magic activation link…</p>
          ) : generateActivationLinkMutation.isError ? (
            <Alert variant="destructive">
              <ShieldAlert className="size-4" />
              <AlertDescription>
                {getErrorMessage(generateActivationLinkMutation.error)}
              </AlertDescription>
            </Alert>
          ) : activationModal.magicLinkUrl ? (
            <div className="flex items-center gap-2">
              <Input
                readOnly
                value={activationModal.magicLinkUrl}
                className="font-mono text-xs"
                onFocus={(e) => e.currentTarget.select()}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopyActivationLink()}
              >
                {activationModal.copied ? (
                  <>
                    <Check className="mr-1.5 size-4" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="mr-1.5 size-4" />
                    Copy
                  </>
                )}
              </Button>
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setActivationModal({
                  isOpen: false,
                  user: null,
                  magicLinkUrl: null,
                  expiresInMinutes: 15,
                  copied: false,
                })
              }
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
