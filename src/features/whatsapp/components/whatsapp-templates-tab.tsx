"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircleIcon,
  ClockIcon,
  ExternalLinkIcon,
  EyeIcon,
  PencilIcon,
  PhoneCallIcon,
  PlusIcon,
  RefreshCwIcon,
  SearchIcon,
  SendIcon,
  Trash2Icon,
  XCircleIcon,
} from "lucide-react";
import { toast } from "sonner";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { ErrorState } from "@/components/molecules/error-state";
import { DataTable } from "@/components/organisms/data-table";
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
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { ROUTES } from "@/config/routes";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { useCan, usePermission } from "@/lib/auth/capabilities";
import { useTenantHref } from "@/lib/tenancy";

import {
  useDeleteTemplateMutation,
  useSubmitTemplateMutation,
  useSyncTemplatesMutation,
  whatsAppTemplatesQueryOptions,
} from "../queries";
import type { WhatsAppTemplate } from "../types";

/** Renders the WhatsApp templates tab component. */
export function WhatsAppTemplatesTab() {
  const href = useTenantHref();
  const [filters, setFilters] = useState({ search: "", category: "ALL" });
  const { search, category } = filters;
  const [dialog, setDialog] = useState<
    { kind: "create" } | { kind: "edit" | "view" | "delete"; template: WhatsAppTemplate } | null
  >(null);
  const viewingTemplate = dialog?.kind === "view" ? dialog?.template : null;
  const deletingTemplate = dialog?.kind === "delete" ? dialog?.template : null;
  const canWrite = usePermission(TENANT_PERMISSIONS.WHATSAPP_TEMPLATE_WRITE);
  const deletePermission = usePermission(TENANT_PERMISSIONS.WHATSAPP_TEMPLATE_DELETE);
  const submitPermission = usePermission(TENANT_PERMISSIONS.WHATSAPP_TEMPLATE_SUBMIT);
  const createAllowed = useCan("whatsapp-templates", "create");
  const updateAllowed = useCan("whatsapp-templates", "update");
  const deleteAllowed = useCan("whatsapp-templates", "delete");
  const submitAllowed = useCan("whatsapp-templates", "submit");
  const syncAllowed = useCan("whatsapp-templates", "sync");
  const accountAllowed = useCan("whatsapp-accounts", "read");
  const canCreate = canWrite && createAllowed && accountAllowed;
  const canUpdate = canWrite && updateAllowed;
  const canDelete = deletePermission && deleteAllowed;
  const canSubmit = submitPermission && submitAllowed;
  const canSync = canWrite && syncAllowed && accountAllowed;

  const { data, isLoading, error, refetch } = useQuery(
    whatsAppTemplatesQueryOptions({
      category: category !== "ALL" ? category : undefined,
      search: search || undefined,
    }),
  );

  const submitMutation = useSubmitTemplateMutation();
  const syncMutation = useSyncTemplatesMutation();
  const deleteMutation = useDeleteTemplateMutation();

  const templates: WhatsAppTemplate[] = data?.items ?? [];

  const handleSync = async () => {
    if (!canSync) return;
    try {
      const res = await syncMutation.mutateAsync();
      toast.success(`Synchronized ${res.count} templates from Meta`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to sync templates"));
    }
  };

  const handleSubmit = async (tpl: WhatsAppTemplate) => {
    if (!canSubmit || tpl?.canSubmit !== true) return;
    try {
      await submitMutation.mutateAsync(tpl.id);
      toast.success(`Template '${tpl.name}' submitted to Meta for approval`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to submit template"));
    }
  };

  const handleConfirmDelete = async () => {
    if (!canDelete || deletingTemplate?.canDelete !== true) return;
    try {
      await deleteMutation.mutateAsync(deletingTemplate.id);
      toast.success(`Template '${deletingTemplate.name}' deleted`);
      setDialog(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete template"));
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "APPROVED":
        return (
          <Badge className="border-success/20 bg-success/10 text-success">
            <CheckCircleIcon className="mr-1 h-3 w-3" />
            Approved
          </Badge>
        );
      case "PENDING":
      case "SUBMITTED":
        return (
          <Badge variant="outline" className="border-warning/30 text-warning">
            <ClockIcon className="mr-1 h-3 w-3" />
            Pending
          </Badge>
        );
      case "REJECTED":
        return (
          <Badge
            variant="destructive"
            className="border-destructive/20 bg-destructive/10 text-destructive"
          >
            <XCircleIcon className="mr-1 h-3 w-3" />
            Rejected
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (isApiError(error, 403))
    return <AccessRestrictedState description="You cannot view these templates." />;
  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />;
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle>Message Templates</CardTitle>
            <CardDescription>
              Create, submit, and manage Meta WhatsApp message templates for notifications and
              campaigns.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {canSync && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleSync}
                disabled={syncMutation.isPending}
              >
                <RefreshCwIcon
                  className={`mr-2 h-3.5 w-3.5 ${syncMutation.isPending ? "animate-spin" : ""}`}
                />
                Sync Meta
              </Button>
            )}
            {canCreate && (
              <Button size="sm" asChild>
                <Link href={href(ROUTES.TENANT_PATHS.WHATSAPP_TEMPLATE_NEW)}>
                  <PlusIcon className="mr-1.5 h-4 w-4" />
                  Create Template
                </Link>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col items-center justify-between gap-3 md:flex-row">
            <div className="relative w-full md:w-72">
              <SearchIcon className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
              <Input
                placeholder="Search templates..."
                value={search}
                onChange={(e) =>
                  setFilters((current) => ({ ...current, search: e?.target?.value }))
                }
                className="pl-8 text-sm"
              />
            </div>
            <div className="flex w-full items-center gap-2 md:w-auto">
              <Select
                value={category}
                onValueChange={(category) => setFilters((current) => ({ ...current, category }))}
              >
                <SelectTrigger className="w-40 text-xs">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Categories</SelectItem>
                  <SelectItem value="UTILITY">Utility</SelectItem>
                  <SelectItem value="MARKETING">Marketing</SelectItem>
                  <SelectItem value="AUTHENTICATION">Authentication</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Templates Table */}
          {isLoading ? (
            <div className="text-muted-foreground p-8 text-center text-sm">
              Loading message templates...
            </div>
          ) : templates.length === 0 ? (
            <div className="space-y-3 rounded-lg border border-dashed p-8 text-center">
              <p className="text-muted-foreground text-sm">No templates found matching criteria.</p>
              {canCreate && (
                <Button size="sm" asChild>
                  <Link href={href(ROUTES.TENANT_PATHS.WHATSAPP_TEMPLATE_NEW)}>
                    <PlusIcon className="mr-1 h-3.5 w-3.5" />
                    Create your first template
                  </Link>
                </Button>
              )}
            </div>
          ) : (
            <DataTable
              label="whatsapp templates tab"
              rows={templates ?? []}
              getRowId={(tpl) => tpl.id}
              loading={false}
              emptyState={null}
              columns={[
                {
                  id: "column-0",
                  heading: <>Template Name</>,
                  className: "text-sm font-semibold",
                  cell: (tpl) => {
                    return <>{tpl.name}</>;
                  },
                },
                {
                  id: "column-1",
                  heading: <>Category</>,
                  cell: (tpl) => {
                    return (
                      <>
                        <Badge variant="outline" className="text-xs">
                          {tpl.category}
                        </Badge>
                      </>
                    );
                  },
                },
                {
                  id: "column-2",
                  heading: <>Language</>,
                  className: "text-muted-foreground text-xs uppercase",
                  cell: (tpl) => {
                    return <>{tpl.language}</>;
                  },
                },
                {
                  id: "column-3",
                  heading: <>Status</>,
                  cell: (tpl) => {
                    return <>{getStatusBadge(tpl.status)}</>;
                  },
                },
                {
                  id: "column-4",
                  heading: <>Meta ID</>,
                  className: "text-muted-foreground font-mono text-xs",
                  cell: (tpl) => {
                    return <>{tpl.metaTemplateId || "—"}</>;
                  },
                },
                {
                  id: "column-5",
                  heading: <>Actions</>,
                  className: "text-right",
                  cell: (tpl) => {
                    return (
                      <>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            title="View template"
                            onClick={() => setDialog({ kind: "view", template: tpl })}
                          >
                            <EyeIcon className="h-3.5 w-3.5" />
                          </Button>
                          {canUpdate &&
                            tpl?.canUpdate === true &&
                            tpl.status !== "SUBMITTED" &&
                            tpl.status !== "PENDING" && (
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                title="Edit template"
                                asChild
                              >
                                <Link
                                  href={href(ROUTES.TENANT_PATHS.WHATSAPP_TEMPLATE_EDIT(tpl.id))}
                                >
                                  <PencilIcon className="h-3.5 w-3.5" />
                                </Link>
                              </Button>
                            )}
                          {canSubmit && tpl?.canSubmit === true && tpl.status === "DRAFT" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-primary h-7 text-xs"
                              onClick={() => handleSubmit(tpl)}
                              disabled={submitMutation.isPending}
                            >
                              <SendIcon className="mr-1 h-3 w-3" />
                              Submit
                            </Button>
                          )}
                          {canDelete && tpl?.canDelete === true && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="text-destructive hover:text-destructive h-7 w-7"
                              title="Delete template"
                              onClick={() => setDialog({ kind: "delete", template: tpl })}
                              disabled={deleteMutation.isPending}
                            >
                              <Trash2Icon className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </>
                    );
                  },
                },
              ]}
            />
          )}
        </CardContent>
      </Card>

      {/* View Template Dialog */}
      <Dialog
        open={!!viewingTemplate}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>{viewingTemplate?.name}</span>
              {viewingTemplate && getStatusBadge(viewingTemplate.status)}
            </DialogTitle>
            <DialogDescription>
              {viewingTemplate?.category} • Language: {viewingTemplate?.language}
              {viewingTemplate?.metaTemplateId
                ? ` • Meta ID: ${viewingTemplate.metaTemplateId}`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {viewingTemplate && (
            <div className="space-y-4">
              {viewingTemplate.rejectionReason && (
                <div className="border-destructive bg-destructive/10 text-destructive dark:border-destructive/50 dark:bg-destructive/10 dark:text-destructive rounded-md border p-3 text-xs">
                  <strong>Rejection Reason:</strong> {viewingTemplate.rejectionReason}
                </div>
              )}

              {/* WhatsApp Preview */}
              <div className="bg-muted dark:bg-muted/80 rounded-xl p-4">
                {(() => {
                  const comps = viewingTemplate.components ?? [];
                  const header = comps.find((c) => c.type === "HEADER");
                  const body = comps.find((c) => c.type === "BODY");
                  const footer = comps.find((c) => c.type === "FOOTER");
                  const buttonsComp = comps.find((c) => c.type === "BUTTONS");
                  const carousel = comps.find((c) => c.type === "CAROUSEL");

                  return (
                    <div className="mx-auto max-w-sm space-y-1.5">
                      <div className="text-foreground bg-background dark:bg-muted space-y-1.5 rounded-lg rounded-tl-none border p-3 text-xs shadow-sm">
                        {header?.format === "TEXT" && header.text && (
                          <p className="font-bold">{header.text}</p>
                        )}
                        {header && header.format && header.format !== "TEXT" && (
                          <div className="bg-muted text-muted-foreground flex h-20 items-center justify-center rounded text-xs font-medium">
                            [{header.format}] Media Header
                          </div>
                        )}
                        {body?.text && <p className="whitespace-pre-wrap">{body.text}</p>}
                        {footer?.text && (
                          <p className="text-muted-foreground border-t pt-1 text-xs">
                            {footer.text}
                          </p>
                        )}
                      </div>

                      {buttonsComp?.buttons?.map((btn, idx) => (
                        <div
                          key={idx}
                          className="text-success dark:text-success bg-background dark:bg-muted flex items-center justify-center gap-1.5 rounded border px-2 py-1.5 text-xs font-semibold shadow-xs"
                        >
                          {btn.type === "URL" && <ExternalLinkIcon className="h-3 w-3" />}
                          {btn.type === "PHONE_NUMBER" && <PhoneCallIcon className="h-3 w-3" />}
                          <span>{btn.text}</span>
                        </div>
                      ))}

                      {carousel?.cards && carousel.cards.length > 0 && (
                        <div className="flex gap-2 overflow-x-auto pt-1">
                          {carousel.cards.map((card, cIdx) => {
                            const cBody = card.components.find((c) => c.type === "BODY");
                            return (
                              <div
                                key={cIdx}
                                className="bg-background dark:bg-muted min-w-45 rounded-lg border p-2 text-xs shadow-xs"
                              >
                                <div className="bg-muted text-muted-foreground mb-1.5 flex h-14 items-center justify-center rounded text-xs">
                                  Card #{cIdx + 1} Media
                                </div>
                                {cBody?.text && <p className="whitespace-pre-wrap">{cBody.text}</p>}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          <DialogFooter>
            {canUpdate &&
              viewingTemplate?.canUpdate === true &&
              viewingTemplate.status !== "SUBMITTED" &&
              viewingTemplate.status !== "PENDING" && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setDialog({ kind: "edit", template: viewingTemplate });
                  }}
                >
                  <PencilIcon className="mr-1.5 h-3.5 w-3.5" />
                  Edit Template
                </Button>
              )}
            <Button onClick={() => setDialog(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={canDelete && deletingTemplate?.canDelete === true}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Delete WhatsApp Template</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{deletingTemplate?.name}</strong>?
              {deletingTemplate?.metaTemplateId
                ? " This will also delete the template from your Meta WhatsApp Business Account."
                : " This draft will be permanently removed."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete Template"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
