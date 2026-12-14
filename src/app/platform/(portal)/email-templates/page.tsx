"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Eye, HistoryIcon, MailIcon, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { EmptyState } from "@/components/molecules/empty-state";
import { PageHeader } from "@/components/molecules/page-header";
import { StatusBadge } from "@/components/molecules/status-badge";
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
import { PlatformPermissionGate, usePlatformTenants } from "@/features/platform";
import { PlatformTemplateStudio } from "@/features/platform-messaging/components/platform-template-studio";
import {
  deleteCrossTenantEmailTemplate,
  deletePlatformEmailTemplate,
  listCrossTenantEmailDeliveryLogs,
  listCrossTenantEmailTemplates,
  listPlatformEmailDeliveryLogs,
  listPlatformEmailTemplates,
  testSendCrossTenantEmailTemplate,
  testSendPlatformEmailTemplate,
  updateCrossTenantEmailTemplate,
  updatePlatformEmailTemplate,
  type PlatformEmailTemplate,
} from "@/features/platform-messaging/email-templates.api";
import { getErrorMessage } from "@/lib/api/errors";
import { usePersistedTab } from "@/lib/hooks";

const PLATFORM_EMAIL_TABS = ["platform", "tenants", "delivery-logs"] as const;

export default function PlatformEmailTemplatesPage() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = usePersistedTab({
    defaultTab: "platform",
    allowedTabs: PLATFORM_EMAIL_TABS,
    storageKey: "platform_email_templates_active_tab",
  });
  const [search, setSearch] = useState("");
  const [selectedTenantId, setSelectedTenantId] = useState("");
  const [logScope, setLogScope] = useState<"platform" | "tenants">("platform");

  const [studioTarget, setStudioTarget] = useState<{
    scope: "platform" | "tenant";
    template: PlatformEmailTemplate | null;
  } | null>(null);
  const [previewTarget, setPreviewTarget] = useState<PlatformEmailTemplate | null>(null);
  const [testTarget, setTestTarget] = useState<{
    scope: "platform" | "tenant";
    template: PlatformEmailTemplate;
  } | null>(null);
  const [testEmail, setTestEmail] = useState("");

  const { data: tenantsData } = usePlatformTenants({ limit: 100 });
  const tenants = tenantsData?.items ?? [];

  const platformTemplatesQuery = useQuery({
    queryKey: ["platform", "email-templates", search],
    queryFn: ({ signal }) =>
      listPlatformEmailTemplates({ search: search.trim() || undefined, limit: 50 }, signal),
  });

  const tenantTemplatesQuery = useQuery({
    queryKey: ["platform", "email-templates", "tenants", selectedTenantId, search],
    queryFn: ({ signal }) =>
      listCrossTenantEmailTemplates(
        {
          tenantId: selectedTenantId || undefined,
          search: search.trim() || undefined,
          limit: 50,
        },
        signal,
      ),
  });

  const platformLogsQuery = useQuery({
    queryKey: ["platform", "email-templates", "logs", "platform"],
    queryFn: ({ signal }) => listPlatformEmailDeliveryLogs({ limit: 50 }, signal),
    enabled: activeTab === "delivery-logs" && logScope === "platform",
  });

  const tenantLogsQuery = useQuery({
    queryKey: ["platform", "email-templates", "logs", "tenants", selectedTenantId],
    queryFn: ({ signal }) =>
      listCrossTenantEmailDeliveryLogs(
        { tenantId: selectedTenantId || undefined, limit: 50 },
        signal,
      ),
    enabled: activeTab === "delivery-logs" && logScope === "tenants",
  });

  const deleteMutation = useMutation({
    mutationFn: async (args: { scope: "platform" | "tenant"; tpl: PlatformEmailTemplate }) => {
      if (args.scope === "platform") return deletePlatformEmailTemplate(args.tpl.id);
      if (!args.tpl.tenantId) throw new Error("Missing tenant ID");
      return deleteCrossTenantEmailTemplate(args.tpl.tenantId, args.tpl.id);
    },
    onSuccess: () => {
      toast.success("Email template deleted");
      void qc.invalidateQueries({ queryKey: ["platform", "email-templates"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const testSendMutation = useMutation({
    mutationFn: async () => {
      if (!testTarget) return;
      if (testTarget.scope === "platform") {
        return testSendPlatformEmailTemplate(testTarget.template.id, testEmail);
      }
      if (!testTarget.template.tenantId) throw new Error("Missing tenant ID");
      return testSendCrossTenantEmailTemplate(
        testTarget.template.tenantId,
        testTarget.template.id,
        testEmail,
      );
    },
    onSuccess: () => {
      toast.success(`Test email sent to ${testEmail}`);
      setTestTarget(null);
      setTestEmail("");
      void qc.invalidateQueries({ queryKey: ["platform", "email-templates", "logs"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const renderTemplateRows = (
    items: PlatformEmailTemplate[],
    isLoading: boolean,
    scope: "platform" | "tenant",
  ) => {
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
          title="No email templates found"
          description={
            scope === "platform"
              ? "Create your first platform-level email template using the Visual Studio."
              : "No tenant email templates match your filters."
          }
          action={
            <Button onClick={() => setStudioTarget({ scope, template: null })} className="gap-2">
              <Plus className="size-4" /> Create Template
            </Button>
          }
        />
      );
    }

    return (
      <div className="space-y-3">
        {items.map((tpl) => (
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
                  {tpl.tenantName ? (
                    <Badge variant="secondary" className="text-xs">
                      {tpl.tenantName}
                    </Badge>
                  ) : null}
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
                      if (scope === "platform") {
                        void updatePlatformEmailTemplate(tpl.id, { status: "PUBLISHED" }).then(
                          () => {
                            toast.success("Template published");
                            void qc.invalidateQueries({
                              queryKey: ["platform", "email-templates"],
                            });
                          },
                        );
                      } else if (tpl.tenantId) {
                        void updateCrossTenantEmailTemplate(tpl.tenantId, tpl.id, {
                          status: "PUBLISHED",
                        }).then(() => {
                          toast.success("Template published");
                          void qc.invalidateQueries({ queryKey: ["platform", "email-templates"] });
                        });
                      }
                    }}
                  >
                    <CheckCircle2 className="mr-1.5 size-3.5" /> Publish
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setTestTarget({ scope, template: tpl })}
                >
                  <Send className="mr-1.5 size-3.5" /> Test
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setStudioTarget({ scope, template: tpl })}
                >
                  <Pencil className="mr-1.5 size-3.5" /> Studio
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => deleteMutation.mutate({ scope, tpl })}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.EMAIL_TEMPLATES_READ}>
      {studioTarget ? (
        <PlatformTemplateStudio
          scope={studioTarget.scope}
          tenantId={selectedTenantId || undefined}
          tenants={tenants}
          initialTemplate={studioTarget.template}
          onBack={() => setStudioTarget(null)}
          onSaved={() => setStudioTarget(null)}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <PageHeader
              title="Email Templates & Delivery"
              description="Design responsive platform email templates with the visual studio, monitor delivery logs, and manage workspace templates."
            />
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                variant="outline"
                onClick={() => setStudioTarget({ scope: "tenant", template: null })}
                className="gap-2 rounded-xl"
              >
                <Plus className="size-4" /> New Tenant Template
              </Button>
              <Button
                onClick={() => setStudioTarget({ scope: "platform", template: null })}
                className="gap-2 rounded-xl"
              >
                <Plus className="size-4" /> New Email Template
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Input
              placeholder="Search templates by name, slug, or subject…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="sm:max-w-sm"
            />
            <select
              aria-label="Filter by tenant workspace"
              value={selectedTenantId}
              onChange={(e) => setSelectedTenantId(e.target.value)}
              className="border-input bg-background h-10 rounded-md border px-3 text-sm"
            >
              <option value="">All Workspaces</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.slug})
                </option>
              ))}
            </select>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList>
              <TabsTrigger value="platform" className="gap-2">
                <MailIcon className="size-4" />
                <span>Platform Templates</span>
              </TabsTrigger>
              <TabsTrigger value="tenants" className="gap-2">
                <MailIcon className="size-4" />
                <span>Tenant Templates</span>
              </TabsTrigger>
              <TabsTrigger value="delivery-logs" className="gap-2">
                <HistoryIcon className="size-4" />
                <span>Delivery Logs</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="platform" className="mt-4">
              {renderTemplateRows(
                platformTemplatesQuery.data?.templates ?? [],
                platformTemplatesQuery.isLoading,
                "platform",
              )}
            </TabsContent>

            <TabsContent value="tenants" className="mt-4">
              {renderTemplateRows(
                tenantTemplatesQuery.data?.templates ?? [],
                tenantTemplatesQuery.isLoading,
                "tenant",
              )}
            </TabsContent>

            <TabsContent value="delivery-logs" className="mt-4 space-y-4">
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant={logScope === "platform" ? "default" : "outline"}
                  onClick={() => setLogScope("platform")}
                >
                  Platform Logs
                </Button>
                <Button
                  size="sm"
                  variant={logScope === "tenants" ? "default" : "outline"}
                  onClick={() => setLogScope("tenants")}
                >
                  Tenant Logs
                </Button>
              </div>

              {(() => {
                const q = logScope === "platform" ? platformLogsQuery : tenantLogsQuery;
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
                if (logs.length === 0) {
                  return (
                    <EmptyState
                      icon={<MailIcon className="size-8" />}
                      title="No delivery logs yet"
                      description="Sent emails will appear here with delivery statuses."
                    />
                  );
                }
                return (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Recent Deliveries</CardTitle>
                      <CardDescription>
                        {logScope === "platform"
                          ? "Platform-level outbound email logs"
                          : "Cross-tenant outbound email logs"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {logs.map((log) => (
                        <div
                          key={log.id}
                          className="flex flex-col justify-between gap-2 rounded-lg border p-3 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{log.subject}</p>
                            <p className="text-muted-foreground text-xs">
                              To: {log.toEmail ?? log.to}
                              {log.tenantName ? ` · ${log.tenantName}` : ""}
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
