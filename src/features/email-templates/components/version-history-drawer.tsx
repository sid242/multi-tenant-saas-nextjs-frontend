"use client";

import { useState } from "react";
import { HistoryIcon, RotateCcwIcon } from "lucide-react";

import { useConfirmation } from "@/components/molecules/confirmation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useCan, usePermission } from "@/lib/auth/capabilities";
import { formatDate } from "@/lib/format";
import { sanitizeEmailHtml } from "@/lib/sanitize-email-html";

import { useRollbackTemplateVersion, useTemplateVersions } from "../queries";
import type { EmailTemplate, EmailTemplateVersion } from "../types";

interface VersionHistoryDrawerProps {
  template: EmailTemplate | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Renders the version history drawer component. */
export function VersionHistoryDrawer({ template, open, onOpenChange }: VersionHistoryDrawerProps) {
  const { confirm, confirmationDialog } = useConfirmation();

  const policyUpdate = useCan("email-templates", "update", template?.tenantId ?? null);
  const canWrite = usePermission(
    TENANT_PERMISSIONS.EMAIL_TEMPLATES_WRITE,
    template?.tenantId ?? null,
  );
  const canRollback = canWrite && policyUpdate && template?.canUpdate === true;
  const { data: versions, isLoading } = useTemplateVersions(template?.id);
  const rollbackMutation = useRollbackTemplateVersion({
    onSuccess: () => onOpenChange(false),
  });

  const [previewVersion, setPreviewVersion] = useState<EmailTemplateVersion | null>(null);

  const handleRollback = async (ver: EmailTemplateVersion) => {
    if (!template || !canRollback) return;
    if (
      await confirm(
        `Are you sure you want to rollback to Version ${ver.version}? A new snapshot of the current template will be preserved.`,
      )
    ) {
      rollbackMutation.mutate({
        templateId: template.id,
        version: ver.version,
      });
    }
  };

  return (
    <>
      {confirmationDialog}
      <>
        <Sheet open={open} onOpenChange={onOpenChange}>
          <SheetContent side="right" className="flex w-full flex-col p-6 sm:max-w-md">
            <SheetHeader className="border-b pb-4">
              <div className="flex items-center gap-2">
                <HistoryIcon className="text-primary size-5" />
                <SheetTitle>Version History</SheetTitle>
              </div>
              <SheetDescription>
                {template?.name} (Current: v{template?.currentVersion})
              </SheetDescription>
            </SheetHeader>

            <div className="flex-1 space-y-4 overflow-y-auto py-4">
              {isLoading ? (
                <div className="flex justify-center py-12">
                  <Spinner className="text-muted-foreground size-6" />
                </div>
              ) : !versions || versions.length === 0 ? (
                <div className="text-muted-foreground py-12 text-center text-sm">
                  No previous snapshots recorded yet. Versions are automatically created whenever
                  the template is edited.
                </div>
              ) : (
                <div className="border-border relative ml-3 space-y-6 border-l">
                  {versions.map((ver) => (
                    <div key={ver.id} className="relative pl-6">
                      <span className="border-background bg-primary absolute top-1.5 -left-2 size-4 rounded-full border-2" />
                      <div className="bg-card space-y-2 rounded-xl border p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="outline" className="font-mono text-xs">
                            v{ver.version}
                          </Badge>
                          <span className="text-muted-foreground text-xs">
                            {formatDate(ver.createdAt)}
                          </span>
                        </div>

                        <div className="line-clamp-1 text-sm font-medium">{ver.subject}</div>

                        {ver.variables?.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {ver.variables.slice(0, 4).map((v) => (
                              <Badge
                                key={v}
                                variant="secondary"
                                className="px-1 py-0 font-mono text-xs"
                              >
                                {`{{${v}}}`}
                              </Badge>
                            ))}
                            {ver.variables.length > 4 && (
                              <span className="text-muted-foreground text-xs">
                                +{ver.variables.length - 4} more
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex items-center justify-end gap-2 border-t pt-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() => setPreviewVersion(ver)}
                          >
                            Preview
                          </Button>
                          {canRollback && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-primary hover:text-primary h-7 gap-1 px-2 text-xs"
                              disabled={rollbackMutation.isPending}
                              onClick={() => handleRollback(ver)}
                            >
                              <RotateCcwIcon className="size-3" />
                              <span>Rollback</span>
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </SheetContent>
        </Sheet>

        {/* Snapshot Preview Dialog */}
        <Dialog open={!!previewVersion} onOpenChange={(o) => !o && setPreviewVersion(null)}>
          <DialogContent className="flex max-h-[85vh] flex-col p-6 sm:max-w-6xl">
            <DialogHeader>
              <DialogTitle>Snapshot Preview: v{previewVersion?.version}</DialogTitle>
              <DialogDescription>Subject: {previewVersion?.subject}</DialogDescription>
            </DialogHeader>

            <div className="grid min-h-0 gap-4 overflow-auto md:grid-cols-2">
              {[
                {
                  label: `Snapshot v${previewVersion?.version ?? ""}`,
                  subject: previewVersion?.subject,
                  html: previewVersion?.htmlContent,
                },
                {
                  label: "Current template",
                  subject: template?.subject,
                  html: template?.htmlContent,
                },
              ].map((item) => (
                <section
                  key={item.label}
                  className="bg-muted/20 min-w-0 space-y-3 rounded-xl border p-4"
                >
                  <h3 className="text-sm font-semibold">{item.label}</h3>
                  <p className="text-muted-foreground text-sm">Subject: {item.subject}</p>
                  <iframe
                    title={item.label}
                    sandbox=""
                    srcDoc={sanitizeEmailHtml(item.html ?? "")}
                    className="bg-background h-100 w-full rounded-lg border"
                  />
                </section>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      </>
    </>
  );
}
