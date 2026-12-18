"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Eye, HistoryIcon, MailIcon, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { EmptyState } from "@/components/molecules/empty-state";
import { PageHeader } from "@/components/molecules/page-header";
import { StatusBadge } from "@/components/molecules/status-badge";
import { TablePagination } from "@/components/molecules/table-pagination";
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
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { DevicePreview } from "@/features/email-templates/components/device-preview";
import { PlatformPermissionGate } from "@/features/platform";
import { PlatformTemplateStudio } from "@/features/platform-messaging/components/platform-template-studio";
import {
  deletePlatformEmailTemplate,
  listPlatformEmailDeliveryLogs,
  listPlatformEmailTemplates,
  testSendPlatformEmailTemplate,
  updatePlatformEmailTemplate,
  type PlatformEmailTemplate,
} from "@/features/platform-messaging/email-templates.api";
import { getErrorMessage } from "@/lib/api/errors";
import { useDebouncedValue, usePersistedTab } from "@/lib/hooks";

const PLATFORM_EMAIL_TABS = ["platform", "delivery-logs"] as const;

export default function PlatformEmailTemplatesPage() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = usePersistedTab({
    defaultTab: "platform",
    allowedTabs: PLATFORM_EMAIL_TABS,
    storageKey: "platform_email_templates_active_tab",
  });
  const [search, setSearch] = useState("");
  const [tplPage, setTplPage] = useState(1);
  const [tplPageSize, setTplPageSize] = useState(10);
  const [logsPage, setLogsPage] = useState(1);
  const [logsPageSize, setLogsPageSize] = useState(10);
  const debouncedSearch = useDebouncedValue(search.trim(), 250);

  const [studioTarget, setStudioTarget] = useState<{
    template: PlatformEmailTemplate | null;
  } | null>(null);
  const [previewTarget, setPreviewTarget] = useState<PlatformEmailTemplate | null>(null);
  const [testTarget, setTestTarget] = useState<{
    template: PlatformEmailTemplate;
  } | null>(null);
  const [testEmail, setTestEmail] = useState("");

  const platformTemplatesQuery = useQuery({
    queryKey: ["platform", "email-templates", debouncedSearch],
    queryFn: ({ signal }) =>
      listPlatformEmailTemplates({ search: debouncedSearch || undefined, limit: 50 }, signal),
  });

  const platformLogsQuery = useQuery({
    queryKey: ["platform", "email-templates", "logs", "platform", debouncedSearch],
    queryFn: ({ signal }) =>
      listPlatformEmailDeliveryLogs({ search: debouncedSearch || undefined, limit: 50 }, signal),
    enabled: activeTab === "delivery-logs",
  });

  const deleteMutation = useMutation({
    mutationFn: (tpl: PlatformEmailTemplate) => deletePlatformEmailTemplate(tpl.id),
    onSuccess: () => {
      toast.success("Email template deleted");
      void qc.invalidateQueries({ queryKey: ["platform", "email-templates"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const testSendMutation = useMutation({
    mutationFn: async () => {
      if (!testTarget) return;
      return testSendPlatformEmailTemplate(testTarget.template.id, testEmail);
    },
    onSuccess: () => {
      toast.success(`Test email sent to ${testEmail}`);
      setTestTarget(null);
      setTestEmail("");
      void qc.invalidateQueries({ queryKey: ["platform", "email-templates", "logs"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const renderTemplateRows = (items: PlatformEmailTemplate[], isLoading: boolean) => {
    if (isLoading) {
      return (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      );
    }

    if (items.length === 0) {
      return (
        <EmptyState
          icon={<MailIcon className="size-8" />}
          title={debouncedSearch ? "No matching templates" : "No email templates found"}
          description={
            debouncedSearch
              ? "No templates match your search query."
              : "Create your first email template using the Visual Studio."
          }
          action={
            debouncedSearch ? (
              <Button variant="outline" onClick={() => setSearch("")}>
                Clear search
              </Button>
            ) : (
              <Button onClick={() => setStudioTarget({ template: null })} className="gap-2">
                <Plus className="size-4" /> Create Template
              </Button>
            )
          }
        />
      );
    }

    const tplTotalPages = Math.max(1, Math.ceil(items.length / tplPageSize));
    const tplSafePage = Math.min(tplPage, tplTotalPages);
    const pagedItems = items.slice((tplSafePage - 1) * tplPageSize, tplSafePage * tplPageSize);

    return (
      <div className="space-y-3">
        {pagedItems.map((tpl) => (
          <Card key={tpl.id} className="border-border/80 rounded-xl">
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{tpl.name}</span>
                  <Badge variant="outline" className="text-xs">
                    {tpl.category}
                  </Badge>
                  <StatusBadge
                    tone={
                      tpl.status === "PUBLISHED"
                        ? "success"
                        : tpl.status === "ARCHIVED"
                          ? "neutral"
                          : "warning"
                    }
                    label={tpl.status}
                  />
                </div>
                <p className="text-muted-foreground truncate text-sm">{tpl.subject}</p>
                <p className="text-muted-foreground text-xs">
                  Slug: <code>{tpl.slug}</code> · v{tpl.currentVersion} · {tpl.locale}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setPreviewTarget(tpl)}>
                  <Eye className="mr-1.5 size-3.5" /> Preview
                </Button>
                {tpl.status !== "PUBLISHED" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      void updatePlatformEmailTemplate(tpl.id, { status: "PUBLISHED" }).then(() => {
                        toast.success("Template published");
                        void qc.invalidateQueries({
                          queryKey: ["platform", "email-templates"],
                        });
                      });
                    }}
                  >
                    <CheckCircle2 className="mr-1.5 size-3.5" /> Publish
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setTestTarget({ template: tpl })}
                >
                  <Send className="mr-1.5 size-3.5" /> Test
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setStudioTarget({ template: tpl })}
                >
                  <Pencil className="mr-1.5 size-3.5" /> Studio
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => deleteMutation.mutate(tpl)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        <TablePagination
          currentPage={tplSafePage}
          totalPages={tplTotalPages}
          totalItems={items.length}
          pageSize={tplPageSize}
          pageSizeOptions={[10, 20, 50]}
          onPageSizeChange={(next) => {
            setTplPageSize(next);
            setTplPage(1);
          }}
          onPageChange={setTplPage}
          itemLabel="templates"
        />
      </div>
    );
  };

  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.EMAIL_TEMPLATES_READ}>
      {studioTarget ? (
        <PlatformTemplateStudio
          initialTemplate={studioTarget.template}
          onBack={() => setStudioTarget(null)}
          onSaved={() => setStudioTarget(null)}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <PageHeader
              title="Email Templates & Delivery"
              description="Design responsive email templates with the visual studio and monitor delivery logs."
            />
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                onClick={() => setStudioTarget({ template: null })}
                className="gap-2 rounded-xl"
              >
                <Plus className="size-4" /> New Email Template
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Input
              placeholder={
                activeTab === "delivery-logs"
                  ? "Search delivery logs by recipient or subject…"
                  : "Search templates by name, slug, or subject…"
              }
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setTplPage(1);
                setLogsPage(1);
              }}
              className="sm:max-w-sm"
            />
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList>
              <TabsTrigger value="platform" className="gap-2">
                <MailIcon className="size-4" />
                <span>Templates</span>
              </TabsTrigger>
              <TabsTrigger value="delivery-logs" className="gap-2">
                <HistoryIcon className="size-4" />
                <span>Delivery Logs</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="platform" className="mt-4">
              {platformTemplatesQuery.isError ? (
                <div
                  role="alert"
                  className="text-destructive rounded-xl border p-6 text-center text-sm"
                >
                  {getErrorMessage(platformTemplatesQuery.error)}
                </div>
              ) : (
                renderTemplateRows(
                  platformTemplatesQuery.data?.templates ?? [],
                  platformTemplatesQuery.isLoading,
                )
              )}
            </TabsContent>

            <TabsContent value="delivery-logs" className="mt-4 space-y-4">
              {(() => {
                const q = platformLogsQuery;
                const logs = q.data?.logs ?? [];
                if (q.isLoading) {
                  return (
                    <div className="space-y-2">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className="h-14 w-full rounded-xl" />
                      ))}
                    </div>
                  );
                }
                if (q.isError) {
                  return (
                    <div
                      role="alert"
                      className="text-destructive rounded-xl border p-6 text-center text-sm"
                    >
                      {getErrorMessage(q.error)}
                    </div>
                  );
                }
                if (logs.length === 0) {
                  return (
                    <EmptyState
                      icon={<MailIcon className="size-8" />}
                      title={debouncedSearch ? "No matching delivery logs" : "No delivery logs yet"}
                      description={
                        debouncedSearch
                          ? "Try clearing your search query to view all delivery logs."
                          : "Sent emails will appear here with delivery statuses."
                      }
                    />
                  );
                }
                const logsTotalPages = Math.max(1, Math.ceil(logs.length / logsPageSize));
                const logsSafePage = Math.min(logsPage, logsTotalPages);
                const pagedLogs = logs.slice(
                  (logsSafePage - 1) * logsPageSize,
                  logsSafePage * logsPageSize,
                );
                return (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Recent Deliveries</CardTitle>
                      <CardDescription>Outbound email logs</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {pagedLogs.map((log) => (
                        <div
                          key={log.id}
                          className="flex flex-col justify-between gap-2 rounded-lg border p-3 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{log.subject}</p>
                            <p className="text-muted-foreground text-xs">
                              To: {log.toEmail ?? log.to}
                            </p>
                            {(log.errorMessage ?? log.lastError) ? (
                              <p className="text-destructive text-xs">
                                {log.errorMessage ?? log.lastError}
                              </p>
                            ) : null}
                          </div>
                          <StatusBadge
                            tone={
                              log.status === "SENT" || log.status === "DELIVERED"
                                ? "success"
                                : log.status === "FAILED" || log.status === "BOUNCED"
                                  ? "destructive"
                                  : "warning"
                            }
                            label={log.status}
                          />
                        </div>
                      ))}
                      <TablePagination
                        currentPage={logsSafePage}
                        totalPages={logsTotalPages}
                        totalItems={logs.length}
                        pageSize={logsPageSize}
                        pageSizeOptions={[10, 20, 50]}
                        onPageSizeChange={(next) => {
                          setLogsPageSize(next);
                          setLogsPage(1);
                        }}
                        onPageChange={setLogsPage}
                        itemLabel="delivery logs"
                      />
                    </CardContent>
                  </Card>
                );
              })()}
            </TabsContent>
          </Tabs>

          <Dialog open={Boolean(previewTarget)} onOpenChange={(o) => !o && setPreviewTarget(null)}>
            <DialogContent className="max-w-4xl">
              <DialogHeader>
                <DialogTitle>{previewTarget?.name}</DialogTitle>
                <DialogDescription>{previewTarget?.subject}</DialogDescription>
              </DialogHeader>
              {previewTarget ? (
                <DevicePreview
                  htmlContent={previewTarget.htmlContent}
                  subject={previewTarget.subject}
                  senderName={previewTarget.senderName ?? undefined}
                  fromEmail={previewTarget.fromEmail ?? undefined}
                  replyTo={previewTarget.replyTo ?? undefined}
                  bodyMaxHeight="420px"
                />
              ) : null}
            </DialogContent>
          </Dialog>

          <Dialog open={Boolean(testTarget)} onOpenChange={(o) => !o && setTestTarget(null)}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Send Test Email</DialogTitle>
                <DialogDescription>
                  Send a live test render of <strong>{testTarget?.template.name}</strong>.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-2 py-2">
                <Label>Recipient Email</Label>
                <Input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="test@yopmail.com"
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setTestTarget(null)}>
                  Cancel
                </Button>
                <Button
                  disabled={testSendMutation.isPending || !testEmail.trim()}
                  onClick={() => testSendMutation.mutate()}
                >
                  {testSendMutation.isPending ? "Sending…" : "Send Test"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      )}
    </PlatformPermissionGate>
  );
}
