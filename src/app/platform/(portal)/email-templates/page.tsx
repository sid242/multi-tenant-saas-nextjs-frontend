"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Mail, Pencil, Plus, Send, Trash2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformPermissionGate, usePlatformTenants } from "@/features/platform";
import {
  createCrossTenantEmailTemplate,
  createPlatformEmailTemplate,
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
  type EmailTemplateCategory,
  type EmailTemplateStatus,
  type PlatformEmailTemplate,
} from "@/features/platform-messaging/email-templates.api";
import { getErrorMessage } from "@/lib/api/errors";

const DEFAULT_HTML = `<!DOCTYPE html>
<html>
  <body style="font-family: sans-serif; padding: 24px; color: #0f172a;">
    <h2>Hello {{name}},</h2>
    <p>This is a platform notification email.</p>
  </body>
</html>`;

export default function PlatformEmailTemplatesPage() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState("platform");
  const [search, setSearch] = useState("");
  const [selectedTenantId, setSelectedTenantId] = useState("");
  const [logScope, setLogScope] = useState<"platform" | "tenants">("platform");

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<PlatformEmailTemplate | null>(null);
  const [editorScope, setEditorScope] = useState<"platform" | "tenant">("platform");
  const [formTenantId, setFormTenantId] = useState("");
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<EmailTemplateCategory>("TRANSACTIONAL");
  const [status, setStatus] = useState<EmailTemplateStatus>("DRAFT");
  const [htmlContent, setHtmlContent] = useState(DEFAULT_HTML);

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
    enabled: activeTab === "logs" && logScope === "platform",
  });

  const tenantLogsQuery = useQuery({
    queryKey: ["platform", "email-templates", "logs", "tenants", selectedTenantId],
    queryFn: ({ signal }) =>
      listCrossTenantEmailDeliveryLogs(
        { tenantId: selectedTenantId || undefined, limit: 50 },
        signal,
      ),
    enabled: activeTab === "logs" && logScope === "tenants",
  });

  const openCreate = (scope: "platform" | "tenant") => {
    setEditorScope(scope);
    setEditingTemplate(null);
    setFormTenantId(selectedTenantId || tenants[0]?.id || "");
    setName("");
    setSubject("");
    setCategory("TRANSACTIONAL");
    setStatus("DRAFT");
    setHtmlContent(DEFAULT_HTML);
    setEditorOpen(true);
  };

  const openEdit = (scope: "platform" | "tenant", tpl: PlatformEmailTemplate) => {
    setEditorScope(scope);
    setEditingTemplate(tpl);
    setFormTenantId(tpl.tenantId ?? "");
    setName(tpl.name);
    setSubject(tpl.subject);
    setCategory(tpl.category);
    setStatus(tpl.status);
    setHtmlContent(tpl.htmlContent);
    setEditorOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = { name, subject, category, status, htmlContent };
      if (editorScope === "platform") {
        if (editingTemplate) {
          return updatePlatformEmailTemplate(editingTemplate.id, payload);
        }
        return createPlatformEmailTemplate(payload);
      }
      const targetTenantId = editingTemplate?.tenantId || formTenantId;
      if (!targetTenantId) throw new Error("Please select a tenant workspace");
      if (editingTemplate) {
        return updateCrossTenantEmailTemplate(targetTenantId, editingTemplate.id, payload);
      }
      return createCrossTenantEmailTemplate(targetTenantId, payload);
    },
    onSuccess: () => {
      toast.success(editingTemplate ? "Email template updated" : "Email template created");
      setEditorOpen(false);
      void qc.invalidateQueries({ queryKey: ["platform", "email-templates"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (args: { scope: "platform" | "tenant"; tpl: PlatformEmailTemplate }) => {
      if (args.scope === "platform") {
        return deletePlatformEmailTemplate(args.tpl.id);
      }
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
          icon={<Mail className="size-8" />}
          title="No email templates found"
          description={
            scope === "platform"
              ? "Create your first platform-level email template."
              : "No tenant email templates match your filters."
          }
          action={
            <Button onClick={() => openCreate(scope)} className="gap-2">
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
              <div className="flex shrink-0 items-center gap-2">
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
                <Button size="sm" variant="outline" onClick={() => openEdit(scope, tpl)}>
                  <Pencil className="mr-1.5 size-3.5" /> Edit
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
      <div className="space-y-6">
        <PageHeader
          title="Email Templates"
          description="Manage global platform email templates and oversee tenant workspace templates & delivery logs."
          actions={
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => openCreate("tenant")} className="gap-2">
                <Plus className="size-4" /> New Tenant Template
              </Button>
              <Button onClick={() => openCreate("platform")} className="gap-2">
                <Plus className="size-4" /> New Platform Template
              </Button>
            </div>
          }
        />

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

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="platform">Platform Templates</TabsTrigger>
            <TabsTrigger value="tenants">Tenant Templates</TabsTrigger>
            <TabsTrigger value="logs">Delivery Logs</TabsTrigger>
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

          <TabsContent value="logs" className="mt-4 space-y-4">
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
                    icon={<Mail className="size-8" />}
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

        <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingTemplate ? "Edit Email Template" : "Create Email Template"}
              </DialogTitle>
              <DialogDescription>
                {editorScope === "platform"
                  ? "Global platform email template"
                  : "Tenant workspace email template"}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-2">
              {editorScope === "tenant" && !editingTemplate ? (
                <div className="grid gap-1.5">
                  <Label>Workspace</Label>
                  <select
                    value={formTenantId}
                    onChange={(e) => setFormTenantId(e.target.value)}
                    className="border-input bg-background h-10 rounded-md border px-3 text-sm"
                  >
                    <option value="">Select workspace…</option>
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.slug})
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label>Template Name</Label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Welcome Email"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>Category</Label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as EmailTemplateCategory)}
                    className="border-input bg-background h-10 rounded-md border px-3 text-sm"
                  >
                    <option value="TRANSACTIONAL">TRANSACTIONAL</option>
                    <option value="NOTIFICATION">NOTIFICATION</option>
                    <option value="MARKETING">MARKETING</option>
                    <option value="CUSTOM">CUSTOM</option>
                  </select>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label>Subject</Label>
                  <Input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Welcome to {{appName}}"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>Status</Label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as EmailTemplateStatus)}
                    className="border-input bg-background h-10 rounded-md border px-3 text-sm"
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="PUBLISHED">PUBLISHED</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label>HTML Content</Label>
                <Textarea
                  rows={8}
                  value={htmlContent}
                  onChange={(e) => setHtmlContent(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditorOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={saveMutation.isPending || !name.trim() || !subject.trim()}
                onClick={() => saveMutation.mutate()}
              >
                {saveMutation.isPending ? "Saving…" : "Save Template"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={Boolean(testTarget)} onOpenChange={(o) => !o && setTestTarget(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Send Test Email</DialogTitle>
              <DialogDescription>
                Send a test render of <strong>{testTarget?.template.name}</strong>.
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
    </PlatformPermissionGate>
  );
}
