"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  LinkIcon,
  RefreshCwIcon,
  UnlinkIcon,
} from "lucide-react";
import { useForm } from "react-hook-form";

import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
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
import { Label } from "@/components/ui/label";
import { Typography } from "@/components/ui/typography";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { getErrorMessage } from "@/lib/api/errors";
import { useCan, usePermission } from "@/lib/auth/capabilities";
import { formatDate, formatDateOnly } from "@/lib/format";

import { createOnboardingSession } from "../api";
import {
  useCompleteOnboardingMutation,
  useDisconnectAccountMutation,
  whatsAppAccountQueryOptions,
} from "../queries";
import { connectAccountSchema, type ConnectAccountFormValues } from "../schemas";

/** Renders the WhatsApp account tab component. */
export function WhatsAppAccountTab() {
  const readPermission = usePermission(TENANT_PERMISSIONS.WHATSAPP_ACCOUNT_READ);
  const readPolicy = useCan("whatsapp-accounts", "read");
  const writePermission = usePermission(TENANT_PERMISSIONS.WHATSAPP_ACCOUNT_MANAGE);
  const writePolicy = useCan("whatsapp-accounts", "update");
  const createPolicy = useCan("whatsapp-accounts", "create");
  const canRead = readPermission && readPolicy;
  const {
    data: account,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({ ...whatsAppAccountQueryOptions(), enabled: canRead });
  const completeMutation = useCompleteOnboardingMutation();
  const disconnectMutation = useDisconnectAccountMutation();

  const [dialog, setDialog] = useState<"connect" | "disconnect" | null>(null);
  const methods = useForm<ConnectAccountFormValues>({
    resolver: zodResolver(connectAccountSchema),
    defaultValues: { wabaId: "", displayName: "", accessToken: "" },
  });
  const canManage = writePermission && writePolicy && account?.canManage === true;
  const canConnect =
    writePermission && (account ? writePolicy && account?.canManage === true : createPolicy);

  const isConnected = account?.connectionStatus === "CONNECTED";

  const handleConnect = async (values: ConnectAccountFormValues) => {
    if (!canConnect) return;
    try {
      // 1. Request a single-use onboarding session state/nonce from backend
      const session = await createOnboardingSession(values?.wabaId);
      // 2. Submit onboarding completion with the validated session state
      await completeMutation.mutateAsync({
        state: session.state,
        wabaId: values?.wabaId,
        displayName: values?.displayName,
        accessToken: values?.accessToken,
      });
      setDialog(null);
      methods.reset();
    } catch (error) {
      methods.setError("root", { message: getErrorMessage(error) });
    }
  };

  const handleDisconnect = async () => {
    if (!canManage || !account) return;
    try {
      await disconnectMutation.mutateAsync(account.id);
      setDialog(null);
    } catch {
      // Error handled by query/toast
    }
  };

  if (!canRead) return <p role="status">Access Restricted: you cannot view WhatsApp accounts.</p>;
  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-muted-foreground flex items-center gap-2">
            <RefreshCwIcon className="h-4 w-4 animate-spin" />
            <span>Loading WhatsApp account details...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive" className="rounded-xl">
        <AlertDescription className="flex items-center justify-between gap-3">
          <span>{getErrorMessage(error, "Could not load WhatsApp account details.")}</span>
          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle>WhatsApp Business Account</CardTitle>
            <CardDescription>
              Connect your Meta WhatsApp Business Account (WABA) to send templates and communicate
              with customers.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {isConnected ? (
              <Badge
                variant="outline"
                className="border-success bg-success/10 text-success dark:bg-success/10"
              >
                <CheckCircle2Icon className="text-success mr-1 h-3.5 w-3.5" />
                Connected
              </Badge>
            ) : (
              <Badge variant="outline" className="text-muted-foreground">
                <AlertCircleIcon className="text-warning mr-1 h-3.5 w-3.5" />
                Not Connected
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          {account && (account.connectionStatus === "RESTRICTED" || account.tokenExpiringSoon) && (
            <div className="border-warning/40 bg-warning/10 text-warning dark:text-warning rounded-lg border p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircleIcon className="text-warning dark:text-warning mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <Typography variant="small" className="leading-snug font-medium">
                      {account.connectionStatus === "RESTRICTED"
                        ? "WhatsApp access token expired"
                        : "WhatsApp access token expiring soon"}
                    </Typography>
                    <Typography variant="help" className="opacity-90">
                      {account.tokenExpiresAt
                        ? `Token expires on ${formatDate(account.tokenExpiresAt)}. Reconnect with a fresh Meta access token to avoid disruption.`
                        : "Reconnect with a fresh Meta access token to restore full messaging access."}
                    </Typography>
                  </div>
                </div>
                {canConnect && (
                  <Button size="sm" variant="outline" onClick={() => setDialog("connect")}>
                    <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5" />
                    Refresh Token
                  </Button>
                )}
              </div>
            </div>
          )}

          {isConnected && account ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-muted-foreground text-xs tracking-wider uppercase">
                  Business Display Name
                </Label>
                <Typography variant="h4" as="p" className="text-base font-semibold">
                  {account.displayName}
                </Typography>
              </div>
              <div className="space-y-1">
                <Label className="text-muted-foreground text-xs tracking-wider uppercase">
                  WABA ID
                </Label>
                <Typography variant="small" as="p" className="font-mono font-normal">
                  {account.wabaId}
                </Typography>
              </div>
              <div className="space-y-1">
                <Label className="text-muted-foreground text-xs tracking-wider uppercase">
                  Connection Status
                </Label>
                <Typography variant="small" as="p" className="font-medium">
                  {account.connectionStatus}
                </Typography>
              </div>
              <div className="space-y-1">
                <Label className="text-muted-foreground text-xs tracking-wider uppercase">
                  Connected At
                </Label>
                <Typography variant="muted">
                  {account.connectedAt ? formatDateOnly(account.connectedAt) : "N/A"}
                </Typography>
              </div>
              <div className="space-y-1">
                <Label className="text-muted-foreground text-xs tracking-wider uppercase">
                  Token Expiration
                </Label>
                <Typography variant="muted">
                  {account.tokenExpiresAt
                    ? formatDateOnly(account.tokenExpiresAt)
                    : "Never / Non-expiring"}
                </Typography>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed p-6 text-center">
              <Typography variant="muted" className="mb-4">
                No WhatsApp Business Account connected to this workspace. Connect your Meta Business
                assets to get started.
              </Typography>
              {canConnect && (
                <Button onClick={() => setDialog("connect")}>
                  <LinkIcon className="mr-2 h-4 w-4" />
                  Connect WhatsApp Account
                </Button>
              )}
            </div>
          )}

          {isConnected && (
            <div className="flex items-center justify-between border-t pt-4">
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                <RefreshCwIcon className="mr-2 h-3.5 w-3.5" />
                Refresh Status
              </Button>
              {canManage && (
                <Button variant="destructive" size="sm" onClick={() => setDialog("disconnect")}>
                  <UnlinkIcon className="mr-2 h-3.5 w-3.5" />
                  Disconnect Account
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Connect Modal */}
      <Dialog
        open={dialog === "connect" && canConnect}
        onOpenChange={(open) => {
          if (!open) {
            setDialog(null);
            methods.reset();
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Connect WhatsApp Business Account</DialogTitle>
            <DialogDescription>
              Enter your Meta WhatsApp Business Account credentials to integrate with the Cloud API.
            </DialogDescription>
          </DialogHeader>
          <FormWrapper methods={methods} onSubmit={handleConnect}>
            <ControlledInput
              name="wabaId"
              label="WhatsApp Business Account ID (WABA ID)"
              placeholder="e.g. 109823487654321"
            />
            <ControlledInput
              name="displayName"
              label="Business Display Name"
              placeholder="e.g. Acme Realty Support"
            />
            <ControlledInput
              name="accessToken"
              label="System User Access Token"
              type="password"
              autoComplete="off"
              placeholder="EAAG..."
            />
            <p className="text-muted-foreground text-xs">
              Your access token is stored securely and is never returned in account details.
            </p>
            {methods?.formState?.errors?.root?.message && (
              <p role="alert" className="text-destructive text-sm">
                {methods?.formState?.errors?.root?.message}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setDialog(null);
                  methods.reset();
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={methods?.formState?.isSubmitting || completeMutation?.isPending}
              >
                {methods?.formState?.isSubmitting || completeMutation?.isPending
                  ? "Connecting..."
                  : "Connect"}
              </Button>
            </DialogFooter>
          </FormWrapper>
        </DialogContent>
      </Dialog>

      {/* Disconnect Modal */}
      <Dialog
        open={dialog === "disconnect" && canManage}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Disconnect WhatsApp Account?</DialogTitle>
            <DialogDescription>
              Disconnecting will disable outgoing messaging and incoming webhooks for this
              workspace. You can reconnect at any time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDisconnect}
              disabled={disconnectMutation.isPending}
            >
              {disconnectMutation.isPending ? "Disconnecting..." : "Disconnect"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
