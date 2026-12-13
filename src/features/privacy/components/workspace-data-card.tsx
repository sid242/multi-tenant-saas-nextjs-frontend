"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Download, Loader2, ShieldAlert, Trash2, Undo2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { ErrorState } from "@/components/molecules/error-state";
import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Separator } from "@/components/ui/separator";
import { useActiveTenant, useTenantContext } from "@/features/tenants";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { formatDateOnly, formatDateTime } from "@/lib/format";

import { workspaceClosureFormSchema } from "../privacy-form.schemas";
import {
  useCancelTenantClosure,
  useRequestTenantClosure,
  useRequestTenantDataExport,
  useTenantClosureStatus,
  useTenantDataExports,
} from "../queries";
import { CoolingPeriodBanner } from "./cooling-period-banner";
import { ExportHistory } from "./export-history";

/** Renders the workspace data card component. */
export function WorkspaceDataCard() {
  const { activeTenant } = useActiveTenant();
  const tenantId = activeTenant?.id ?? "";
  const tenantSlug = activeTenant?.slug ?? "";
  const { data: tenantContext } = useTenantContext(tenantSlug || tenantId);
  const canCloseWorkspace = tenantContext?.membership?.roles?.includes("OWNER") ?? false;

  const {
    data: exportsList,
    isLoading: exportsLoading,
    error: exportsError,
    refetch: reloadExports,
  } = useTenantDataExports(tenantId);
  const { mutate: requestExport, isPending: exportPending } = useRequestTenantDataExport(tenantId);

  const { data: closureStatus, isLoading: closureLoading } = useTenantClosureStatus(tenantId);
  const { mutateAsync: requestClosure, isPending: closurePending } =
    useRequestTenantClosure(tenantId);
  const { mutate: cancelClosure, isPending: cancelPending } = useCancelTenantClosure(tenantId);

  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const closureSchema = workspaceClosureFormSchema(tenantSlug);
  const methods = useForm<z.infer<typeof closureSchema>>({
    resolver: zodResolver(closureSchema),
    defaultValues: { slugConfirmation: "", reason: "" },
  });

  const handleRequestExport = () => {
    requestExport(undefined, {
      onSuccess: () => {
        toast.success("Workspace data export initiated. The file will be available shortly.");
      },
      onError: (err: Error) => {
        toast.error(err.message || "Failed to initiate workspace data export.");
      },
    });
  };

  const handleConfirmClosure = async (values: z.infer<typeof closureSchema>) => {
    if (closurePending) return;
    try {
      await requestClosure({
        slugConfirmation: values.slugConfirmation,
        reason: values.reason || undefined,
      });
      setCloseDialogOpen(false);
      methods.reset();
      toast.success("Workspace closed. A 30-day grace period is now active.");
    } catch (error) {
      methods.setError("root", { message: getErrorMessage(error) });
    }
  };

  const handleCancelClosure = () => {
    cancelClosure(undefined, {
      onSuccess: () => {
        toast.success("Workspace closure canceled. Workspace restored to ACTIVE.");
      },
      onError: (err: Error) => {
        toast.error(err.message || "Failed to cancel workspace closure.");
      },
    });
  };

  const isClosed = closureStatus?.isClosed ?? false;

  return (
    <div className="space-y-6">
      {/* 1. Full Workspace Data Export */}
      <Card className="border-border/60 shadow-xs">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold">Workspace Data Export</CardTitle>
              <CardDescription className="text-xs">
                Export a complete archive of your workspace metadata, members roster, roles matrix,
                billing history, and files manifest.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRequestExport}
              disabled={exportPending || !tenantId}
            >
              {exportPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Export Workspace Data
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {exportsError ? (
            isApiError(exportsError, 403) ? (
              <AccessRestrictedState description="You cannot view these exports." />
            ) : (
              <ErrorState
                message={getErrorMessage(exportsError)}
                onRetry={() => void reloadExports()}
              />
            )
          ) : (
            <ExportHistory items={exportsList ?? []} loading={exportsLoading} />
          )}
        </CardContent>
      </Card>

      {isClosed && closureStatus?.purgeScheduledAt && (
        <CoolingPeriodBanner
          key={closureStatus.purgeScheduledAt}
          deadline={closureStatus.purgeScheduledAt}
        />
      )}
      {/* 2. Workspace Closure (Danger Zone) */}
      {canCloseWorkspace && (
        <Card className="border-destructive/30 shadow-xs">
          <CardHeader>
            <CardTitle className="text-destructive text-base font-semibold">
              Danger Zone &mdash; Close Workspace
            </CardTitle>
            <CardDescription className="text-xs">
              Initiate workspace closure. All members will lose write access, and a 30-day grace
              period will begin before permanent purging.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isClosed ? (
              <Alert variant="destructive" className="border-destructive/50 bg-destructive/5">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle className="text-sm font-semibold">
                  Workspace Scheduled for Purge (30-Day Grace Period Active)
                </AlertTitle>
                <AlertDescription className="mt-1 space-y-3 text-xs">
                  <p>
                    This workspace was closed on{" "}
                    <strong>
                      {closureStatus?.closedAt
                        ? formatDateOnly(closureStatus.closedAt)
                        : "recently"}
                    </strong>{" "}
                    and is scheduled for permanent data purge on{" "}
                    <strong>
                      {closureStatus?.purgeScheduledAt
                        ? formatDateTime(closureStatus.purgeScheduledAt)
                        : "the end of the 30-day grace period"}
                    </strong>
                    . An Owner can cancel closure and restore the workspace at any time before then.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCancelClosure}
                    disabled={cancelPending}
                    className="border-destructive/40 hover:bg-destructive/10"
                  >
                    {cancelPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Undo2 className="mr-2 h-4 w-4" />
                    )}
                    Cancel Closure &amp; Restore Workspace
                  </Button>
                </AlertDescription>
              </Alert>
            ) : (
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-medium">30-Day Grace Period Protection</p>
                  <p className="text-muted-foreground text-xs">
                    Closing a workspace freezes write operations and schedules all tenant data,
                    files, and memberships for permanent purge after 30 days. The slug cannot be
                    reused for 90 days.
                  </p>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setCloseDialogOpen(true)}
                  disabled={closureLoading}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Close Workspace
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={canCloseWorkspace && closeDialogOpen} onOpenChange={setCloseDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <FormWrapper methods={methods} onSubmit={handleConfirmClosure}>
            {methods.formState.errors.root?.message && (
              <p role="alert" className="text-destructive text-sm">
                {methods.formState.errors.root.message}
              </p>
            )}
            <DialogHeader>
              <DialogTitle className="text-destructive flex items-center gap-2">
                <ShieldAlert className="h-5 w-5" />
                Close Workspace &ldquo;{activeTenant?.name}&rdquo;
              </DialogTitle>
              <DialogDescription className="text-xs">
                This action initiates workspace deactivation. Please review the lifecycle:
              </DialogDescription>
            </DialogHeader>

            <div className="text-muted-foreground space-y-3 text-xs">
              <ul className="list-disc space-y-1 pl-5">
                <li>A 30-day read-only grace period starts immediately.</li>
                <li>Active subscriptions will be suspended to stop future billing.</li>
                <li>
                  After 30 days, all database records, files in S3, and API keys will be permanently
                  purged.
                </li>
                <li>
                  The slug &ldquo;{tenantSlug}&rdquo; is preserved for 90 days to prevent reuse.
                </li>
              </ul>

              <Separator />

              <ControlledInput
                name="slugConfirmation"
                label={`Type ${tenantSlug} to confirm`}
                placeholder={tenantSlug}
                disabled={closurePending}
                required
              />

              <ControlledInput
                name="reason"
                label="Closure reason (optional)"
                disabled={closurePending}
              />
            </div>

            <DialogFooter className="mt-4 gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCloseDialogOpen(false)}
                disabled={closurePending}
              >
                Cancel
              </Button>
              <Button variant="destructive" size="sm" type="submit" disabled={closurePending}>
                {closurePending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirm Workspace Closure
              </Button>
            </DialogFooter>
          </FormWrapper>
        </DialogContent>
      </Dialog>
    </div>
  );
}
