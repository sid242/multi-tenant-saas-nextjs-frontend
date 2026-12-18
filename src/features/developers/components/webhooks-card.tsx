"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  CheckIcon,
  CopyIcon,
  KeyRoundIcon,
  MoreVerticalIcon,
  PlusIcon,
  RefreshCwIcon,
  SendIcon,
  Trash2Icon,
  WebhookIcon,
  XCircleIcon,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { ErrorState } from "@/components/molecules/error-state";
import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { ResponsiveFilterChips } from "@/components/molecules/responsive-filter-chips";
import { SubmitButton } from "@/components/molecules/submit-button";
import { TablePagination } from "@/components/molecules/table-pagination";
import { DataTable } from "@/components/organisms/data-table";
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
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useActiveTenant } from "@/features/tenants";
import { useCan, usePermission } from "@/lib/auth/capabilities";
import { formatDate } from "@/lib/format";

import {
  useCreateWebhookEndpoint,
  useDeleteWebhookEndpoint,
  useRedeliverWebhook,
  useRotateWebhookSecret,
  useSendTestWebhook,
  useWebhookDeliveries,
  useWebhookEndpoints,
} from "../queries";
import {
  createWebhookEndpointSchema,
  WEBHOOK_EVENTS,
  type CreateWebhookEndpointValues,
} from "../schemas";
import type { WebhookEndpointItem } from "../types";

/** Renders the webhooks card component. */
export function WebhooksCard() {
  const { activeTenant } = useActiveTenant();
  const tenantId = activeTenant?.id;
  const canReadRbac = usePermission(TENANT_PERMISSIONS.WEBHOOKS_READ, tenantId);
  const canReadPolicy = useCan("webhooks", "read", tenantId);
  const canRead = canReadRbac && canReadPolicy;
  const canManageRbac = usePermission(TENANT_PERMISSIONS.WEBHOOKS_MANAGE, tenantId);
  const canCreatePolicy = useCan("webhooks", "create", tenantId);
  const canCreate = canManageRbac && canCreatePolicy;
  const canManagePolicy = useCan("webhooks", "manage", tenantId);
  const canUpdatePolicy = useCan("webhooks", "update", tenantId);
  const canDeletePolicy = useCan("webhooks", "delete", tenantId);

  const { data, isLoading, isError, error, refetch } = useWebhookEndpoints(tenantId, {
    enabled: canRead,
  });
  const createMutation = useCreateWebhookEndpoint(tenantId);
  const deleteMutation = useDeleteWebhookEndpoint(tenantId);
  const rotateSecretMutation = useRotateWebhookSecret(tenantId);
  const sendTestMutation = useSendTestWebhook(tenantId);

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [selectedEndpointForDeliveries, setSelectedEndpointForDeliveries] =
    useState<WebhookEndpointItem | null>(null);
  const [confirmDeleteEndpoint, setConfirmDeleteEndpoint] = useState<WebhookEndpointItem | null>(
    null,
  );

  const methods = useForm<CreateWebhookEndpointValues>({
    resolver: zodResolver(createWebhookEndpointSchema),
    defaultValues: {
      url: "",
      description: "",
      events: ["*"],
    },
  });

  const selectedEvents =
    useWatch({
      control: methods.control,
      name: "events",
    }) ?? [];

  const handleEventToggle = (eventValue: string, checked: boolean) => {
    const current = new Set(selectedEvents);
    if (checked) {
      current.add(eventValue);
    } else {
      current.delete(eventValue);
    }
    methods.setValue("events", Array.from(current), { shouldValidate: true });
  };

  const handleCreateSubmit = async (values: CreateWebhookEndpointValues) => {
    try {
      const res = await createMutation.mutateAsync(values);
      setCreatedSecret(res.secret);
      setCreateDialogOpen(false);
      methods.reset();
    } catch {
      // Handled by onError toast
    }
  };

  const handleRotateSecret = async (endpoint: WebhookEndpointItem) => {
    try {
      const res = await rotateSecretMutation.mutateAsync(endpoint.id);
      setCreatedSecret(res.secret);
    } catch {
      // Handled by onError toast
    }
  };

  const handleDelete = async (endpoint: WebhookEndpointItem) => {
    try {
      await deleteMutation.mutateAsync(endpoint.id);
      setConfirmDeleteEndpoint(null);
    } catch {
      // Handled by onError toast
    }
  };

  const handleSendTest = async (endpoint: WebhookEndpointItem) => {
    try {
      await sendTestMutation.mutateAsync(endpoint.id);
    } catch {
      // Handled by onError toast
    }
  };

  const copySecret = async (secret: string) => {
    try {
      await navigator.clipboard.writeText(secret);
      setCopiedSecret(true);
      toast.success("Signing secret copied to clipboard");
      setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      toast.error("Failed to copy secret");
    }
  };

  const items = data?.items ?? [];

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <WebhookIcon className="text-primary size-4" />
              Outbound Webhooks
            </CardTitle>
            <CardDescription className="text-xs">
              Broadcast real-time HTTP events to external web servers when resources change in your
              workspace.
            </CardDescription>
          </div>
          {canCreate && (
            <Button
              size="sm"
              onClick={() => setCreateDialogOpen(true)}
              className="gap-1.5 self-start sm:self-auto"
            >
              <PlusIcon className="size-3.5" />
              Add Endpoint
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {!canRead ? (
            <div className="text-muted-foreground py-8 text-center text-xs">
              Your workspace role or policy does not grant access to webhook endpoints.
            </div>
          ) : isLoading ? (
            <div className="text-muted-foreground flex h-32 items-center justify-center text-xs">
              Loading webhook endpoints...
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
              <div className="text-destructive text-xs">
                {error instanceof Error ? error.message : "Failed to load webhook endpoints."}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
                Retry
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="border-border/60 flex flex-col items-center justify-center rounded-lg border border-dashed py-10 text-center">
              <div className="bg-muted/60 rounded-full p-3">
                <WebhookIcon className="text-muted-foreground size-6" />
              </div>
              <h4 className="mt-3 text-sm font-medium">No webhook endpoints configured</h4>
              <p className="text-muted-foreground mt-1 max-w-sm text-xs">
                Set up an HTTPS endpoint to receive HMAC-signed event notifications when members,
                files, or billing change.
              </p>
              {canCreate && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCreateDialogOpen(true)}
                  className="mt-4 gap-1.5"
                >
                  <PlusIcon className="size-3.5" />
                  Add your first endpoint
                </Button>
              )}
            </div>
          ) : (
            <div className="border-border/50 overflow-x-auto rounded-md border">
              <DataTable
                label="webhooks card"
                rows={items ?? []}
                getRowId={(endpoint) => endpoint.id}
                loading={false}
                emptyState={null}
                columns={[
                  {
                    id: "column-0",
                    heading: <>Endpoint URL</>,
                    className: "max-w-xs font-mono text-xs",
                    cell: (endpoint) => {
                      return (
                        <>
                          <div className="truncate font-medium">{endpoint.url}</div>
                          {endpoint.description && (
                            <div className="text-muted-foreground truncate font-sans text-xs">
                              {endpoint.description}
                            </div>
                          )}
                        </>
                      );
                    },
                  },
                  {
                    id: "column-1",
                    heading: <>Status</>,
                    className: "text-xs",
                    cell: (endpoint) => {
                      return (
                        <>
                          {endpoint.status === "ACTIVE" ? (
                            <Badge
                              variant="outline"
                              className="border-success/30 bg-success/10 text-success dark:text-success gap-1 text-xs"
                            >
                              <CheckCircle2Icon className="size-3" />
                              Active
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="border-destructive/30 bg-destructive/10 text-destructive gap-1 text-xs"
                            >
                              <XCircleIcon className="size-3" />
                              Disabled
                            </Badge>
                          )}
                        </>
                      );
                    },
                  },
                  {
                    id: "column-2",
                    heading: <>Subscribed Events</>,
                    className: "text-xs",
                    cell: (endpoint) => {
                      return (
                        <>
                          <div className="flex flex-wrap gap-1">
                            {endpoint.events?.map((evt) => (
                              <Badge
                                key={evt}
                                variant="secondary"
                                className="px-1.5 py-0 text-xs font-normal"
                              >
                                {evt}
                              </Badge>
                            ))}
                          </div>
                        </>
                      );
                    },
                  },
                  {
                    id: "column-3",
                    heading: <>Failures</>,
                    className: "text-muted-foreground text-xs",
                    cell: (endpoint) => {
                      return (
                        <>
                          {endpoint.failureCount > 0 ? (
                            <span className="text-destructive font-semibold">
                              {endpoint.failureCount} failed
                            </span>
                          ) : (
                            "0"
                          )}
                        </>
                      );
                    },
                  },
                  {
                    id: "column-4",
                    heading: <>Created</>,
                    className: "text-muted-foreground text-xs",
                    cell: (endpoint) => {
                      return <>{formatDate(endpoint.createdAt)}</>;
                    },
                  },
                  {
                    id: "column-5",
                    heading: <>Actions</>,
                    className: "text-right",
                    cell: (endpoint) => {
                      return (
                        <>
                          {(() => {
                            const canSendTestRow =
                              canManageRbac && (endpoint?.canManage ?? canManagePolicy);
                            const canRotateRow =
                              canManageRbac && (endpoint?.canUpdate ?? canUpdatePolicy);
                            const canDeleteRow =
                              canManageRbac && (endpoint?.canDelete ?? canDeletePolicy);
                            return (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="size-7">
                                    <MoreVerticalIcon className="size-3.5" />
                                    <span className="sr-only">Actions</span>
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-40">
                                  <DropdownMenuItem
                                    onClick={() => setSelectedEndpointForDeliveries(endpoint)}
                                    className="gap-2 text-xs"
                                  >
                                    <WebhookIcon className="size-3.5" />
                                    View Deliveries
                                  </DropdownMenuItem>
                                  {canSendTestRow && (
                                    <DropdownMenuItem
                                      onClick={() => handleSendTest(endpoint)}
                                      disabled={sendTestMutation.isPending}
                                      className="gap-2 text-xs"
                                    >
                                      <SendIcon className="size-3.5" />
                                      Send Test Ping
                                    </DropdownMenuItem>
                                  )}
                                  {canRotateRow && (
                                    <DropdownMenuItem
                                      onClick={() => handleRotateSecret(endpoint)}
                                      className="gap-2 text-xs"
                                    >
                                      <KeyRoundIcon className="size-3.5" />
                                      Rotate Secret
                                    </DropdownMenuItem>
                                  )}
                                  {canDeleteRow && (
                                    <DropdownMenuItem
                                      onClick={() => setConfirmDeleteEndpoint(endpoint)}
                                      className="text-destructive focus:text-destructive gap-2 text-xs"
                                    >
                                      <Trash2Icon className="size-3.5" />
                                      Delete Endpoint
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

      {/* ─── Add Endpoint Dialog ──────────────────────────────────────────── */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Add Webhook Endpoint</DialogTitle>
            <DialogDescription className="text-xs">
              Configure a destination URL to receive event payloads with HMAC-SHA256 signatures.
            </DialogDescription>
          </DialogHeader>

          <FormWrapper methods={methods} onSubmit={handleCreateSubmit} className="space-y-4">
            <ControlledInput
              name="url"
              label="Endpoint URL"
              placeholder="https://api.yourdomain.com/webhooks"
              required
            />

            <ControlledInput
              name="description"
              label="Description (Optional)"
              placeholder="e.g. Zapier lead ingestion, Customer sync"
            />

            <div className="space-y-2">
              <label className="text-xs font-medium">Subscribed Events</label>
              <div className="border-border/50 grid max-h-48 gap-2 overflow-y-auto rounded-lg border p-3">
                {WEBHOOK_EVENTS.map((evt) => {
                  const isChecked = selectedEvents.includes(evt.value);
                  return (
                    <div key={evt.value} className="flex items-start gap-2.5">
                      <Checkbox
                        id={`evt-${evt.value}`}
                        checked={isChecked}
                        onCheckedChange={(c) => handleEventToggle(evt.value, Boolean(c))}
                        className="mt-0.5"
                      />
                      <div className="grid gap-0.5 leading-none">
                        <label
                          htmlFor={`evt-${evt.value}`}
                          className="cursor-pointer text-xs font-medium"
                        >
                          {evt.label}
                        </label>
                        <p className="text-muted-foreground text-xs">{evt.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateDialogOpen(false)}
              >
                Cancel
              </Button>
              <SubmitButton size="sm" pending={createMutation.isPending} pendingText="Saving...">
                Create Endpoint
              </SubmitButton>
            </DialogFooter>
          </FormWrapper>
        </DialogContent>
      </Dialog>

      {/* ─── Secret Display Dialog (Shown Once) ───────────────────────────── */}
      <Dialog
        open={Boolean(createdSecret)}
        onOpenChange={(open) => {
          if (!open) setCreatedSecret(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="bg-success/10 text-success mx-auto flex size-10 items-center justify-center rounded-full">
              <KeyRoundIcon className="size-5" />
            </div>
            <DialogTitle className="text-center text-base">Webhook Signing Secret</DialogTitle>
            <DialogDescription className="text-center text-xs">
              Use this secret to verify signatures in the <code>X-Webhook-Signature</code> header.
              It will not be shown again.
            </DialogDescription>
          </DialogHeader>

          <div className="border-border/60 bg-muted/50 relative rounded-lg border p-3 font-mono text-xs break-all">
            {createdSecret}
          </div>

          <DialogFooter className="pt-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCreatedSecret(null)}
            >
              Close
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => createdSecret && copySecret(createdSecret)}
              className="gap-1.5"
            >
              {copiedSecret ? (
                <CheckIcon className="size-3.5" />
              ) : (
                <CopyIcon className="size-3.5" />
              )}
              {copiedSecret ? "Copied" : "Copy Secret"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Deliveries Drawer ────────────────────────────────────────────── */}
      <Sheet
        open={Boolean(selectedEndpointForDeliveries)}
        onOpenChange={(open) => !open && setSelectedEndpointForDeliveries(null)}
      >
        <SheetContent className="w-full overflow-y-auto p-4 sm:max-w-lg sm:p-6">
          <SheetHeader className="p-0 pb-4">
            <SheetTitle className="flex items-center gap-2 text-base">
              <WebhookIcon className="text-primary size-4" />
              Delivery History
            </SheetTitle>
            <SheetDescription className="truncate font-mono text-xs">
              {selectedEndpointForDeliveries?.url}
            </SheetDescription>
          </SheetHeader>

          {selectedEndpointForDeliveries && (
            <DeliveriesList
              tenantId={tenantId}
              endpointId={selectedEndpointForDeliveries.id}
              canRetry={
                canManageRbac && (selectedEndpointForDeliveries.canManage ?? canManagePolicy)
              }
            />
          )}
        </SheetContent>
      </Sheet>

      {/* ─── Confirm Delete Dialog ────────────────────────────────────────── */}
      <Dialog
        open={Boolean(confirmDeleteEndpoint)}
        onOpenChange={(open) => !open && setConfirmDeleteEndpoint(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="bg-destructive/10 text-destructive mx-auto flex size-10 items-center justify-center rounded-full">
              <AlertCircleIcon className="size-5" />
            </div>
            <DialogTitle className="text-center text-base">Delete Webhook Endpoint</DialogTitle>
            <DialogDescription className="text-center text-xs">
              Are you sure you want to delete this endpoint? Outbound events will no longer be
              dispatched to this destination.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmDeleteEndpoint(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={() => confirmDeleteEndpoint && handleDelete(confirmDeleteEndpoint)}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete Endpoint"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function DeliveriesList({
  tenantId,
  endpointId,
  canRetry,
}: {
  tenantId?: string;
  endpointId: string;
  canRetry: boolean;
}) {
  const [filters, setFilters] = useState<{
    status: "all" | "PENDING" | "SUCCESS" | "FAILED";
    httpStatus: string;
    page: number;
  }>({ status: "all", httpStatus: "", page: 1 });
  const httpStatus =
    /^\d{3}$/.test(filters.httpStatus) &&
    Number(filters.httpStatus) >= 100 &&
    Number(filters.httpStatus) <= 599
      ? Number(filters.httpStatus)
      : undefined;
  const { data, isLoading, error, refetch } = useWebhookDeliveries(tenantId, endpointId, {
    status: filters.status,
    httpStatus,
    page: filters.page,
    limit: 20,
  });
  const redeliverMutation = useRedeliverWebhook(tenantId, endpointId);

  const deliveries = data?.items ?? [];

  if (isLoading) {
    return (
      <div className="text-muted-foreground flex h-32 items-center justify-center text-xs">
        Loading deliveries...
      </div>
    );
  }

  if (error)
    return <ErrorState message="Could not load delivery history." onRetry={() => void refetch()} />;
  if (
    deliveries.length === 0 &&
    filters.status === "all" &&
    !filters.httpStatus &&
    filters.page === 1
  ) {
    return (
      <div className="mt-8 flex flex-col items-center justify-center text-center">
        <p className="text-muted-foreground text-xs">No deliveries recorded yet.</p>
        <p className="text-muted-foreground mt-1 text-xs">
          Click &quot;Send Test Ping&quot; from the actions menu to verify delivery.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <ResponsiveFilterChips
          label="Delivery status"
          value={filters.status}
          onChange={(status) => setFilters((previous) => ({ ...previous, status, page: 1 }))}
          options={[
            { value: "all", label: "All" },
            { value: "PENDING", label: "PENDING" },
            { value: "SUCCESS", label: "SUCCESS" },
            { value: "FAILED", label: "FAILED" },
          ]}
        />
        <Input
          type="number"
          min={100}
          max={599}
          aria-label="HTTP response code"
          placeholder="HTTP code"
          value={filters.httpStatus}
          onChange={(event) =>
            setFilters((previous) => ({ ...previous, httpStatus: event.target.value, page: 1 }))
          }
          className="sm:w-32"
        />
      </div>
      <div className="text-muted-foreground flex items-center justify-between text-xs">
        <span>Recent Events ({deliveries.length})</span>
        <Button variant="ghost" size="sm" onClick={() => refetch()} className="h-7 gap-1 text-xs">
          <RefreshCwIcon className="size-3" />
          Refresh
        </Button>
      </div>

      <div className="space-y-2">
        {deliveries.map((delivery) => (
          <div
            key={delivery.id}
            className="border-border/50 bg-card space-y-2 rounded-lg border p-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge
                  variant={delivery.deliveryStatus === "SUCCESS" ? "default" : "destructive"}
                  className="px-1.5 py-0 text-xs"
                >
                  {delivery.deliveryStatus}
                </Badge>
                <code className="text-xs font-semibold">{delivery.event}</code>
              </div>
              <span className="text-muted-foreground text-xs">
                {formatDate(delivery.createdAt)}
              </span>
            </div>

            <div className="text-muted-foreground flex items-center justify-between text-xs">
              <span>
                HTTP Status: <strong>{delivery.httpStatus ?? "N/A"}</strong>
                {delivery.durationMs ? ` (${delivery.durationMs}ms)` : ""}
              </span>
              {canRetry && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1 px-2 text-xs"
                  disabled={redeliverMutation.isPending}
                  onClick={() => redeliverMutation.mutate(delivery.id)}
                >
                  <RefreshCwIcon className="size-2.5" />
                  Redeliver
                </Button>
              )}
            </div>

            <details className="rounded-xl border p-3">
              <summary className="cursor-pointer font-medium">
                Payload & response · attempt {delivery.attemptNumber}
              </summary>
              <div className="mt-3 space-y-3">
                <div>
                  <p className="font-medium">Request payload</p>
                  <pre className="bg-muted max-h-64 overflow-auto rounded-lg p-3 text-xs">
                    {JSON.stringify(delivery.payload ?? {}, null, 2)}
                  </pre>
                </div>
                <div>
                  <p className="font-medium">Response</p>
                  <pre className="bg-muted max-h-64 overflow-auto rounded-lg p-3 text-xs break-all whitespace-pre-wrap">
                    {delivery.responseBody ?? "No response body recorded"}
                  </pre>
                </div>
              </div>
            </details>
            {delivery.error && (
              <div className="bg-destructive/10 text-destructive rounded p-2 font-mono text-xs break-all">
                {delivery.error}
              </div>
            )}
          </div>
        ))}
      </div>
      <TablePagination
        currentPage={filters.page}
        totalPages={Math.ceil((data?.total ?? 0) / 20)}
        totalItems={data?.total ?? 0}
        pageSize={20}
        onPageChange={(page) => setFilters((previous) => ({ ...previous, page }))}
      />
    </div>
  );
}
