"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Download, FileText, Loader2, ShieldAlert, Trash2, Undo2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { ErrorState } from "@/components/molecules/error-state";
import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Separator } from "@/components/ui/separator";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { formatDateOnly, formatDateTime } from "@/lib/format";

import { accountDeletionFormSchema } from "../privacy-form.schemas";
import {
  useAccountDeletionStatus,
  useCancelAccountDeletion,
  useConsentStatus,
  useRequestAccountDeletion,
  useRequestUserDataExport,
  useUserDataExports,
} from "../queries";
import { CoolingPeriodBanner } from "./cooling-period-banner";
import { ExportHistory } from "./export-history";

/** Renders the data privacy card component. */
export function DataPrivacyCard() {
  const {
    data: exportsList,
    isLoading: exportsLoading,
    error: exportsError,
    refetch: reloadExports,
  } = useUserDataExports();
  const { mutate: requestExport, isPending: exportPending } = useRequestUserDataExport();

  const { data: deletionStatus, isLoading: deletionLoading } = useAccountDeletionStatus();
  const { mutateAsync: requestDeletion, isPending: deletionPending } = useRequestAccountDeletion();
  const { mutate: cancelDeletion, isPending: cancelPending } = useCancelAccountDeletion();

  const { data: consentData } = useConsentStatus();

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const methods = useForm<z.infer<typeof accountDeletionFormSchema>>({
    resolver: zodResolver(accountDeletionFormSchema),
    defaultValues: { password: "", reason: "" },
  });

  const handleRequestExport = () => {
    requestExport(undefined, {
      onSuccess: () => {
        toast.success("Data export initiated. Your file will be ready shortly.");
      },
      onError: (err: Error) => {
        toast.error(err.message || "Failed to initiate data export.");
      },
    });
  };

  const handleConfirmDeletion = async (values: z.infer<typeof accountDeletionFormSchema>) => {
    if (deletionPending) return;
    try {
      await requestDeletion({
        password: values.password || undefined,
        reason: values.reason || undefined,
      });
      setDeleteDialogOpen(false);
      methods.reset();
      toast.success("Account deletion request submitted. 14-day cooling period active.");
    } catch (error) {
      methods.setError("root", { message: getErrorMessage(error) });
    }
  };

  const handleCancelDeletion = () => {
    cancelDeletion(undefined, {
      onSuccess: () => {
        toast.success("Account deletion canceled. Your account remains active.");
      },
      onError: (err: Error) => {
        toast.error(err.message || "Failed to cancel account deletion.");
      },
    });
  };

  const isCoolingPeriodActive = deletionStatus?.status === "COOLING_PERIOD";

  return (
    <div className="space-y-6">
      {/* 1. Personal Data Export (DSAR) */}
      <Card className="border-border/60 shadow-xs">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold">Data Export (DSAR)</CardTitle>
              <CardDescription className="text-xs">
                Download a machine-readable archive (JSON) of your personal profile, addresses,
                login history, and file metadata in compliance with GDPR and India DPDP.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRequestExport}
              disabled={exportPending}
            >
              {exportPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Requesting...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Request Data Export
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

      {isCoolingPeriodActive && deletionStatus?.graceEndsAt && (
        <CoolingPeriodBanner
          key={deletionStatus.graceEndsAt}
          deadline={deletionStatus.graceEndsAt}
        />
      )}
      {/* 2. Consent & Legal Documents */}
      {consentData?.documents && consentData.documents.length > 0 && (
        <Card className="border-border/60 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Legal & Policy Consents</CardTitle>
            <CardDescription className="text-xs">
              Review mandatory terms and policies governing your account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-border/40 border-border/60 divide-y rounded-md border">
              {consentData.documents.map((doc) => (
                <div key={doc.documentId} className="flex items-center justify-between p-3 text-xs">
                  <div className="space-y-0.5">
                    <p className="font-medium">{doc.title}</p>
                    <p className="text-muted-foreground">
                      Version {doc.version} &bull; Effective {formatDateOnly(doc.effectiveAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={doc.isAccepted ? "default" : "secondary"}>
                      {doc.isAccepted ? "Accepted" : "Action Required"}
                    </Badge>
                    <Button variant="ghost" size="sm" asChild>
                      <a href={doc.url} target="_blank" rel="noopener noreferrer">
                        <FileText className="mr-1.5 h-3.5 w-3.5" />
                        View Document
                      </a>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 3. Delete Account (Danger Zone) */}
      <Card className="border-destructive/30 shadow-xs">
        <CardHeader>
          <CardTitle className="text-destructive text-base font-semibold">
            Danger Zone &mdash; Delete Account
          </CardTitle>
          <CardDescription className="text-xs">
            Permanently close and anonymize your personal account and remove your credentials.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isCoolingPeriodActive ? (
            <Alert variant="destructive" className="border-destructive/50 bg-destructive/5">
              <ShieldAlert className="h-4 w-4" />
              <AlertTitle className="text-sm font-semibold">
                Account Deletion Scheduled (Cooling Period Active)
              </AlertTitle>
              <AlertDescription className="mt-1 space-y-3 text-xs">
                <p>
                  Your account is scheduled for permanent anonymization on{" "}
                  <strong>
                    {deletionStatus?.graceEndsAt
                      ? formatDateTime(deletionStatus.graceEndsAt)
                      : "the end of your 14-day cooling period"}
                  </strong>
                  . You can cancel this request at any time before that date to keep your account.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCancelDeletion}
                  disabled={cancelPending}
                  className="border-destructive/40 hover:bg-destructive/10"
                >
                  {cancelPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Undo2 className="mr-2 h-4 w-4" />
                  )}
                  Cancel Deletion &amp; Keep Account
                </Button>
              </AlertDescription>
            </Alert>
          ) : (
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-medium">14-Day Grace Period Protection</p>
                <p className="text-muted-foreground text-xs">
                  Submitting a deletion request enters a 14-day cooling period. Note: You must
                  transfer ownership of any workspaces where you are the sole Owner first.
                </p>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setDeleteDialogOpen(true)}
                disabled={deletionLoading}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Account
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <FormWrapper methods={methods} onSubmit={handleConfirmDeletion}>
            {methods.formState.errors.root?.message && (
              <p role="alert" className="text-destructive text-sm">
                {methods.formState.errors.root.message}
              </p>
            )}
            <DialogHeader>
              <DialogTitle className="text-destructive flex items-center gap-2">
                <ShieldAlert className="h-5 w-5" />
                Request Account Deletion
              </DialogTitle>
              <DialogDescription className="text-xs">
                Are you sure you want to request account deletion? Please review the consequences:
              </DialogDescription>
            </DialogHeader>

            <div className="text-muted-foreground space-y-3 text-xs">
              <ul className="list-disc space-y-1 pl-5">
                <li>A 14-day cooling period will begin immediately.</li>
                <li>You will be logged out of all active sessions across devices.</li>
                <li>
                  After 14 days, your profile data, email, and credentials will be irreversibly
                  anonymized.
                </li>
                <li>
                  You cannot delete your account if you are the sole Owner of an active workspace.
                </li>
              </ul>

              <Separator />

              <ControlledInput
                name="password"
                type="password"
                autoComplete="current-password"
                label="Confirm password"
                disabled={deletionPending}
              />

              <ControlledInput
                name="reason"
                label="Reason for leaving (optional)"
                disabled={deletionPending}
              />
            </div>

            <DialogFooter className="mt-4 gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDeleteDialogOpen(false)}
                disabled={deletionPending}
              >
                Cancel
              </Button>
              <Button variant="destructive" size="sm" type="submit" disabled={deletionPending}>
                {deletionPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirm Deletion Request
              </Button>
            </DialogFooter>
          </FormWrapper>
        </DialogContent>
      </Dialog>
    </div>
  );
}
