"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangleIcon,
  KeyIcon,
  MoreVerticalIcon,
  PlusIcon,
  RefreshCwIcon,
  ShieldAlertIcon,
  Trash2Icon,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { CopyableValue } from "@/components/molecules/copyable-value";
import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { DataTable } from "@/components/organisms/data-table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useActiveTenant } from "@/features/tenants";
import { useCan, usePermission } from "@/lib/auth/capabilities";
import { formatDate } from "@/lib/format";

import { useApiKeys, useCreateApiKey, useRevokeApiKey, useRotateApiKey } from "../queries";
import { API_KEY_SCOPES, createApiKeySchema, type CreateApiKeyValues } from "../schemas";
import type { ApiKeyItem } from "../types";

/** Renders the api keys card component. */
export function ApiKeysCard() {
  const { activeTenant } = useActiveTenant();
  const tenantId = activeTenant?.id;
  const canReadRbac = usePermission(TENANT_PERMISSIONS.API_KEYS_READ, tenantId);
  const canReadPolicy = useCan("api-keys", "read", tenantId);
  const canRead = canReadRbac && canReadPolicy;
  const canManageRbac = usePermission(TENANT_PERMISSIONS.API_KEYS_MANAGE, tenantId);
  const canCreatePolicy = useCan("api-keys", "create", tenantId);
  const canCreate = canManageRbac && canCreatePolicy;
  const canRotatePolicy = useCan("api-keys", "update", tenantId);
  const canRevokePolicy = useCan("api-keys", "delete", tenantId);

  const { data, isLoading, isError, error, refetch } = useApiKeys(tenantId, { enabled: canRead });
  const createMutation = useCreateApiKey(tenantId);
  const rotateMutation = useRotateApiKey(tenantId);
  const revokeMutation = useRevokeApiKey(tenantId);

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createdRawKey, setCreatedRawKey] = useState<string | null>(null);

  const [confirmRevokeKey, setConfirmRevokeKey] = useState<ApiKeyItem | null>(null);
  const [confirmRotateKey, setConfirmRotateKey] = useState<ApiKeyItem | null>(null);

  const methods = useForm<CreateApiKeyValues>({
    resolver: zodResolver(createApiKeySchema),
    defaultValues: {
      name: "",
      scopes: ["members:read", "files:read"],
      rateLimitPerMin: 60,
      allowedIps: "",
      expiresInDays: 365,
    },
  });

  const selectedScopes =
    useWatch({
      control: methods.control,
      name: "scopes",
    }) ?? [];

  const handleScopeToggle = (scopeValue: string, checked: boolean) => {
    const current = new Set(selectedScopes);
    if (checked) {
      current.add(scopeValue);
    } else {
      current.delete(scopeValue);
    }
    methods.setValue("scopes", Array.from(current), { shouldValidate: true });
  };

  const handleCreateSubmit = async (values: CreateApiKeyValues) => {
    try {
      const res = await createMutation.mutateAsync(values);
      setCreatedRawKey(res.rawKey);
      setCreateDialogOpen(false);
      methods.reset();
    } catch {
      // Handled by mutation onError toast
    }
  };

  const handleRotate = async (key: ApiKeyItem) => {
    try {
      const res = await rotateMutation.mutateAsync(key.id);
      setConfirmRotateKey(null);
      setCreatedRawKey(res.rawKey);
    } catch {
      // Handled by mutation onError toast
    }
  };

  const handleRevoke = async (key: ApiKeyItem) => {
    try {
      await revokeMutation.mutateAsync(key.id);
      setConfirmRevokeKey(null);
    } catch {
      // Handled by mutation onError toast
    }
  };

  const items = data?.items ?? [];

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyIcon className="text-primary size-4" />
              API Keys
            </CardTitle>
            <CardDescription className="text-xs">
              Manage developer access tokens for integrating programmatic agents and services.
            </CardDescription>
          </div>
          {canCreate && (
            <Button
              size="sm"
              onClick={() => setCreateDialogOpen(true)}
              className="gap-1.5 self-start sm:self-auto"
            >
              <PlusIcon className="size-3.5" />
              Generate New Key
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {!canRead ? (
            <div className="text-muted-foreground py-8 text-center text-xs">
              Your workspace role or policy does not grant access to API keys.
            </div>
          ) : isLoading ? (
            <div className="text-muted-foreground flex h-32 items-center justify-center text-xs">
              Loading API keys...
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
              <div className="text-destructive text-xs">
                {error instanceof Error ? error.message : "Failed to load API keys."}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
                Retry
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="border-border/60 flex flex-col items-center justify-center rounded-lg border border-dashed py-10 text-center">
              <div className="bg-muted/60 rounded-full p-3">
                <KeyIcon className="text-muted-foreground size-6" />
              </div>
              <h4 className="mt-3 text-sm font-medium">No API keys created</h4>
              <p className="text-muted-foreground mt-1 max-w-sm text-xs">
                Generate an API key to authenticate requests against the public <code>/v1</code>{" "}
                REST API.
              </p>
              {canCreate && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCreateDialogOpen(true)}
                  className="mt-4 gap-1.5"
                >
                  <PlusIcon className="size-3.5" />
                  Create your first key
                </Button>
              )}
            </div>
          ) : (
            <div className="border-border/50 overflow-x-auto rounded-md border">
              <DataTable
                label="api keys card"
                rows={items ?? []}
                getRowId={(key) => key.id}
                loading={false}
                emptyState={null}
                columns={[
                  {
                    id: "column-0",
                    heading: <>Key Name</>,
                    className: "text-xs font-medium",
                    cell: (key) => {
                      return <>{key.name}</>;
                    },
                  },
                  {
                    id: "column-1",
                    heading: <>Token Identifier</>,
                    className: "text-muted-foreground font-mono text-xs",
                    cell: (key) => {
                      return (
                        <>
                          <code>{key.prefix}••••••••</code>
                        </>
                      );
                    },
                  },
                  {
                    id: "column-2",
                    heading: <>Scopes</>,
                    className: "text-xs",
                    cell: (key) => {
                      return (
                        <>
                          <div className="flex flex-wrap gap-1">
                            {key.scopes?.map((scope) => (
                              <Badge
                                key={scope}
                                variant="secondary"
                                className="px-1.5 py-0 text-xs font-normal"
                              >
                                {scope}
                              </Badge>
                            ))}
                          </div>
                        </>
                      );
                    },
                  },
                  {
                    id: "column-3",
                    heading: <>Rate Limit</>,
                    className: "text-muted-foreground text-xs",
                    cell: (key) => {
                      return <>{key.rateLimitPerMin} req/min</>;
                    },
                  },
                  {
                    id: "column-4",
                    heading: <>Last Used</>,
                    className: "text-muted-foreground text-xs",
                    cell: (key) => {
                      return <>{key.lastUsedAt ? formatDate(key.lastUsedAt) : "Never"}</>;
                    },
                  },
                  {
                    id: "column-5",
                    heading: <>Created</>,
                    className: "text-muted-foreground text-xs",
                    cell: (key) => {
                      return <>{formatDate(key.createdAt)}</>;
                    },
                  },
                  {
                    id: "column-6",
                    heading: <>Actions</>,
                    className: "text-right",
                    cell: (key) => {
                      return (
                        <>
                          {(() => {
                            const canRotateRow =
                              canManageRbac && (key?.canRotate ?? canRotatePolicy);
                            const canRevokeRow =
                              canManageRbac && (key?.canRevoke ?? canRevokePolicy);
                            if (!canRotateRow && !canRevokeRow) return null;
                            return (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="size-7">
                                    <MoreVerticalIcon className="size-3.5" />
                                    <span className="sr-only">Actions</span>
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-36">
                                  {canRotateRow && (
                                    <DropdownMenuItem
                                      onClick={() => setConfirmRotateKey(key)}
                                      className="gap-2 text-xs"
                                    >
                                      <RefreshCwIcon className="size-3.5" />
                                      Rotate Key
                                    </DropdownMenuItem>
                                  )}
                                  {canRevokeRow && (
                                    <DropdownMenuItem
                                      onClick={() => setConfirmRevokeKey(key)}
                                      className="text-destructive focus:text-destructive gap-2 text-xs"
                                    >
                                      <Trash2Icon className="size-3.5" />
                                      Revoke Key
                                    </DropdownMenuItem>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            );
                          })()}
                        </>
                      );
                    },
                  },
                ]}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* ─── Create API Key Dialog ────────────────────────────────────────── */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Generate API Key</DialogTitle>
            <DialogDescription className="text-xs">
              Create a secret API key to authenticate external systems and automated workflows.
            </DialogDescription>
          </DialogHeader>

          <FormWrapper methods={methods} onSubmit={handleCreateSubmit} className="space-y-4">
            <ControlledInput
              name="name"
              label="Key Name"
              placeholder="e.g. Production CI/CD, Agent Pipeline"
              required
            />

            <div className="space-y-2">
              <label className="text-xs font-medium">Access Scopes</label>
              <div className="border-border/50 grid gap-2 rounded-lg border p-3">
                {API_KEY_SCOPES.map((scope) => {
                  const isChecked = selectedScopes.includes(scope.value);
                  return (
                    <div key={scope.value} className="flex items-start gap-2.5">
                      <Checkbox
                        id={`scope-${scope.value}`}
                        checked={isChecked}
                        onCheckedChange={(c) => handleScopeToggle(scope.value, Boolean(c))}
                        className="mt-0.5"
                      />
                      <div className="grid gap-0.5 leading-none">
                        <label
                          htmlFor={`scope-${scope.value}`}
                          className="cursor-pointer text-xs font-medium"
                        >
                          {scope.label}
                        </label>
                        <p className="text-muted-foreground text-xs">{scope.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <ControlledInput
                name="rateLimitPerMin"
                label="Rate Limit (req/min)"
                type="number"
                min={10}
                max={1000}
              />
              <ControlledInput
                name="expiresInDays"
                label="Expires in (days)"
                type="number"
                min={0}
                max={730}
              />
            </div>

            <ControlledInput
              name="allowedIps"
              label="IP Whitelist (Optional)"
              placeholder="e.g. 192.168.1.1, 10.0.0.0/24"
            />

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateDialogOpen(false)}
              >
                Cancel
              </Button>
              <SubmitButton
                size="sm"
                pending={createMutation.isPending}
                pendingText="Generating..."
              >
                Generate Key
              </SubmitButton>
            </DialogFooter>
          </FormWrapper>
        </DialogContent>
      </Dialog>

      {/* ─── Raw Key Display Dialog (Shown Once) ───────────────────────────── */}
      <Dialog
        open={Boolean(createdRawKey)}
        onOpenChange={(open) => {
          if (!open) setCreatedRawKey(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="bg-success/10 text-success mx-auto flex size-10 items-center justify-center rounded-full">
              <KeyIcon className="size-5" />
            </div>
            <DialogTitle className="text-center text-base">Save Your API Key</DialogTitle>
            <DialogDescription className="text-center text-xs">
              Please copy your new API key now. For security purposes, you will not be able to view
              it again.
            </DialogDescription>
          </DialogHeader>

          <Alert
            variant="destructive"
            className="border-warning/40 bg-warning/10 text-warning dark:text-warning"
          >
            <AlertTriangleIcon className="text-warning dark:text-warning size-4" />
            <AlertTitle className="text-xs font-semibold">Important Security Warning</AlertTitle>
            <AlertDescription className="text-xs">
              Never commit this token to source control or expose it in client-side code.
            </AlertDescription>
          </Alert>

          {createdRawKey && (
            <CopyableValue key={createdRawKey} value={createdRawKey} label="Copy API key" />
          )}

          <DialogFooter className="pt-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCreatedRawKey(null)}
            >
              I have stored it safely
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Confirm Rotate Dialog ────────────────────────────────────────── */}
      <Dialog
        open={Boolean(confirmRotateKey)}
        onOpenChange={(open) => !open && setConfirmRotateKey(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="bg-warning/10 text-warning mx-auto flex size-10 items-center justify-center rounded-full">
              <RefreshCwIcon className="size-5" />
            </div>
            <DialogTitle className="text-center text-base">Rotate API Key</DialogTitle>
            <DialogDescription className="text-center text-xs">
              Rotating key <strong>{confirmRotateKey?.name}</strong> will instantly invalidate the
              previous key. Any systems using the old token will be rejected immediately.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmRotateKey(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={rotateMutation.isPending}
              onClick={() => confirmRotateKey && handleRotate(confirmRotateKey)}
            >
              {rotateMutation.isPending ? "Rotating..." : "Rotate Key Now"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Confirm Revoke Dialog ────────────────────────────────────────── */}
      <Dialog
        open={Boolean(confirmRevokeKey)}
        onOpenChange={(open) => !open && setConfirmRevokeKey(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="bg-destructive/10 text-destructive mx-auto flex size-10 items-center justify-center rounded-full">
              <ShieldAlertIcon className="size-5" />
            </div>
            <DialogTitle className="text-center text-base">Revoke API Key</DialogTitle>
            <DialogDescription className="text-center text-xs">
              Are you sure you want to revoke <strong>{confirmRevokeKey?.name}</strong>? This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmRevokeKey(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={revokeMutation.isPending}
              onClick={() => confirmRevokeKey && handleRevoke(confirmRevokeKey)}
            >
              {revokeMutation.isPending ? "Revoking..." : "Revoke Key"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
