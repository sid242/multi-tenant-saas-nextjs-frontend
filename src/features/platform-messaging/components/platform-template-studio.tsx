"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftIcon,
  CodeIcon,
  EyeIcon,
  FileCodeIcon,
  HistoryIcon,
  LayoutTemplateIcon,
  RotateCcwIcon,
  SaveIcon,
  SendIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import type { EditorRef } from "react-email-editor";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ControlledInput, ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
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
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DevicePreview } from "@/features/email-templates/components/device-preview";
import { VariableHelper } from "@/features/email-templates/components/variable-helper";
import {
  CATEGORY_SELECT_OPTIONS,
  DEFAULT_STARTER_HTML,
  STATUS_SELECT_OPTIONS,
} from "@/features/email-templates/constants";
import { getErrorMessage } from "@/lib/api/errors";

import {
  createCrossTenantEmailTemplate,
  createPlatformEmailTemplate,
  listPlatformEmailTemplateVersions,
  rollbackPlatformEmailTemplateVersion,
  testSendCrossTenantEmailTemplate,
  testSendPlatformEmailTemplate,
  updateCrossTenantEmailTemplate,
  updatePlatformEmailTemplate,
  type PlatformEmailTemplate,
} from "../email-templates.api";

const MonacoEditor = dynamic(
  () =>
    import("@/features/email-templates/components/monaco-code-editor").then(
      (mod) => mod.MonacoCodeEditor,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="bg-muted/20 flex h-120 w-full items-center justify-center">
        <Spinner className="text-primary size-6" />
        <span className="text-muted-foreground ml-2 text-xs">Loading Monaco Code Editor...</span>
      </div>
    ),
  },
);

const EmailEditor = dynamic(() => import("react-email-editor").then((mod) => mod.default), {
  ssr: false,
  loading: () => (
    <div className="bg-muted/20 flex h-145 w-full items-center justify-center">
      <Spinner className="text-primary size-6" />
      <span className="text-muted-foreground ml-2 text-xs">Loading Visual Email Builder...</span>
    </div>
  ),
});

interface UnlayerExportData {
  html: string;
  design: Record<string, unknown>;
}

const studioSchema = z.object({
  name: z.string().trim().min(1, "Template name is required"),
  slug: z.string().trim(),
  subject: z.string().trim().min(1, "Subject is required"),
  category: z.enum(["MARKETING", "TRANSACTIONAL", "NOTIFICATION", "CUSTOM"]),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  description: z.string(),
  senderName: z.string(),
  fromEmail: z.union([z.literal(""), z.email()]),
  replyTo: z.union([z.literal(""), z.email()]),
  htmlContent: z.string().min(1, "Email body is required"),
});
type StudioInput = z.infer<typeof studioSchema>;

export interface PlatformTemplateStudioProps {
  scope: "platform" | "tenant";
  tenantId?: string;
  tenants?: Array<{ id: string; name: string; slug: string }>;
  initialTemplate?: PlatformEmailTemplate | null;
  onBack: () => void;
  onSaved: () => void;
}

export function PlatformTemplateStudio({
  scope,
  tenantId: initialTenantId,
  tenants = [],
  initialTemplate,
  onBack,
  onSaved,
}: PlatformTemplateStudioProps) {
  const qc = useQueryClient();
  const { resolvedTheme } = useTheme();
  const isEditing = Boolean(initialTemplate?.id);

  const [selectedTenantId, setSelectedTenantId] = useState(
    initialTemplate?.tenantId ?? initialTenantId ?? tenants[0]?.id ?? "",
  );
  const [tools, setTools] = useState({
    variables: false,
    testSend: false,
    versions: false,
  });
  const [testEmail, setTestEmail] = useState("");
  const [studioState, setStudioState] = useState<{
    editorMode: "code" | "visual";
    mobileTab: "editor" | "preview";
  }>({
    editorMode: initialTemplate?.designJson ? "visual" : "code",
    mobileTab: "editor",
  });

  const methods = useForm<StudioInput>({
    resolver: zodResolver(studioSchema),
    defaultValues: {
      name: initialTemplate?.name ?? "",
      slug: initialTemplate?.slug ?? "",
      subject: initialTemplate?.subject ?? "",
      category: initialTemplate?.category ?? "CUSTOM",
      status: initialTemplate?.status ?? "DRAFT",
      description: initialTemplate?.description ?? "",
      senderName: initialTemplate?.senderName ?? "",
      fromEmail: initialTemplate?.fromEmail ?? "",
      replyTo: initialTemplate?.replyTo ?? "",
      htmlContent: initialTemplate?.htmlContent ?? DEFAULT_STARTER_HTML,
    },
  });
  const values = methods.watch();
  const emailEditorRef = useRef<EditorRef | null>(null);

  const versionsQuery = useQuery({
    queryKey: ["platform", "email-templates", "versions", initialTemplate?.id],
    queryFn: ({ signal }) => listPlatformEmailTemplateVersions(initialTemplate!.id, signal),
    enabled: Boolean(isEditing && scope === "platform" && tools.versions),
  });

  const rollbackMutation = useMutation({
    mutationFn: (version: number) =>
      rollbackPlatformEmailTemplateVersion(initialTemplate!.id, version),
    onSuccess: (updated) => {
      toast.success(`Rolled back to version ${updated.currentVersion}`);
      methods.reset({
        name: updated.name,
        slug: updated.slug,
        subject: updated.subject,
        category: updated.category,
        status: updated.status,
        description: updated.description ?? "",
        senderName: updated.senderName ?? "",
        fromEmail: updated.fromEmail ?? "",
        replyTo: updated.replyTo ?? "",
        htmlContent: updated.htmlContent,
      });
      setTools((t) => ({ ...t, versions: false }));
      void qc.invalidateQueries({ queryKey: ["platform", "email-templates"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const testSendMutation = useMutation({
    mutationFn: async () => {
      if (!initialTemplate?.id) return;
      if (scope === "platform") {
        return testSendPlatformEmailTemplate(initialTemplate.id, testEmail);
      }
      const tid = initialTemplate.tenantId ?? selectedTenantId;
      if (!tid) throw new Error("Missing tenant ID");
      return testSendCrossTenantEmailTemplate(tid, initialTemplate.id, testEmail);
    },
    onSuccess: () => {
      toast.success(`Test email sent to ${testEmail}`);
      setTools((t) => ({ ...t, testSend: false }));
      setTestEmail("");
      void qc.invalidateQueries({ queryKey: ["platform", "email-templates", "logs"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleInsertVariable = (tag: string) =>
    methods.setValue("htmlContent", values.htmlContent + tag, { shouldDirty: true });

  const handleVisualEditorReady = () => {
    if (initialTemplate?.designJson && emailEditorRef?.current?.editor) {
      emailEditorRef.current.editor.loadDesign(
        initialTemplate.designJson as unknown as Parameters<
          NonNullable<EditorRef["editor"]>["loadDesign"]
        >[0],
      );
    }
  };

  const handleSubmit = async (input: StudioInput) => {
    try {
      const visual =
        studioState.editorMode === "visual" && emailEditorRef.current?.editor
          ? await new Promise<UnlayerExportData>((resolve) =>
              emailEditorRef.current?.editor?.exportHtml(resolve),
            )
          : null;

      const payload = {
        name: input.name,
        slug: input.slug || undefined,
        subject: input.subject,
        category: input.category,
        status: input.status,
        description: input.description || undefined,
        senderName: input.senderName || null,
        fromEmail: input.fromEmail || null,
        replyTo: input.replyTo || null,
        htmlContent: visual ? visual.html : input.htmlContent,
        designJson: visual ? visual.design : (initialTemplate?.designJson ?? null),
      };

      if (scope === "platform") {
        if (isEditing && initialTemplate?.id) {
          await updatePlatformEmailTemplate(initialTemplate.id, payload);
          toast.success("Platform email template updated");
        } else {
          await createPlatformEmailTemplate(payload);
          toast.success("Platform email template created");
        }
      } else {
        const tid = initialTemplate?.tenantId || selectedTenantId;
        if (!tid) {
          toast.error("Please select a tenant workspace");
          return;
        }
        if (isEditing && initialTemplate?.id) {
          await updateCrossTenantEmailTemplate(tid, initialTemplate.id, payload);
          toast.success("Tenant email template updated");
        } else {
          await createCrossTenantEmailTemplate(tid, payload);
          toast.success("Tenant email template created");
        }
      }

      void qc.invalidateQueries({ queryKey: ["platform", "email-templates"] });
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const isSaving = methods.formState.isSubmitting;

  return (
    <FormWrapper methods={methods} onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-card/80 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 shadow-xs backdrop-blur-xs">
        <div className="flex items-center gap-3">
          <Button type="button" variant="outline" size="icon" onClick={onBack} aria-label="Back">
            <ArrowLeftIcon className="size-4" />
          </Button>
          <div>
            <h1 className="text-lg font-bold tracking-tight">
              {isEditing ? `Edit: ${initialTemplate?.name}` : "New Email Template"}
            </h1>
            <p className="text-muted-foreground text-xs">
              {scope === "platform"
                ? "Platform-wide email template studio with visual builder & live preview"
                : "Tenant workspace email template studio"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setTools((t) => ({ ...t, variables: true }))}
            className="gap-1.5"
          >
            <FileCodeIcon className="size-4" /> Variables
          </Button>
          {isEditing && scope === "platform" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setTools((t) => ({ ...t, versions: true }))}
              className="gap-1.5"
            >
              <HistoryIcon className="size-4" /> Versions
            </Button>
          )}
          {isEditing && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setTools((t) => ({ ...t, testSend: true }))}
              className="gap-1.5"
            >
              <SendIcon className="size-4" /> Test Send
            </Button>
          )}
          <Button type="submit" size="sm" disabled={isSaving} className="gap-1.5">
            {isSaving ? <Spinner className="size-4" /> : <SaveIcon className="size-4" />}
            {isSaving ? "Saving..." : "Save Template"}
          </Button>
        </div>
      </div>

      {/* Metadata bar */}
      <div className="bg-card grid gap-4 rounded-2xl border p-4 sm:grid-cols-2 lg:grid-cols-4">
        {scope === "tenant" && !isEditing && (
          <div className="grid gap-1.5">
            <Label>Workspace</Label>
            <select
              value={selectedTenantId}
              onChange={(e) => setSelectedTenantId(e.target.value)}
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
        )}
        <ControlledInput name="name" label="Template Name" placeholder="e.g. Welcome Email" />
        <ControlledInput name="slug" label="Slug (optional)" placeholder="welcome-email" />
        <ControlledSelect
          name="category"
          label="Category"
          options={CATEGORY_SELECT_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          returnPrimitiveValue
          isClearable={false}
        />
        <ControlledSelect
          name="status"
          label="Status"
          options={STATUS_SELECT_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          returnPrimitiveValue
          isClearable={false}
        />
        <div className="sm:col-span-2">
          <ControlledInput
            name="subject"
            label="Email Subject"
            placeholder="Welcome to {{org_name}}, {{customer_name}}!"
          />
        </div>
        <ControlledInput name="senderName" label="Sender Name" placeholder="Platform Team" />
        <ControlledInput name="fromEmail" label="From Email" placeholder="noreply@domain.com" />
      </div>

      {/* Studio Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs
          value={studioState.editorMode}
          onValueChange={(v) =>
            setStudioState((s) => ({ ...s, editorMode: v as "code" | "visual" }))
          }
        >
          <TabsList>
            <TabsTrigger value="code" className="gap-1.5">
              <CodeIcon className="size-4" /> HTML Code
            </TabsTrigger>
            <TabsTrigger value="visual" className="gap-1.5">
              <LayoutTemplateIcon className="size-4" /> Visual Builder
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="lg:hidden">
          <Tabs
            value={studioState.mobileTab}
            onValueChange={(v) =>
              setStudioState((s) => ({ ...s, mobileTab: v as "editor" | "preview" }))
            }
          >
            <TabsList>
              <TabsTrigger value="editor">Editor</TabsTrigger>
              <TabsTrigger value="preview" className="gap-1.5">
                <EyeIcon className="size-4" /> Preview
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Split Editor & Live Preview */}
      {studioState.editorMode === "visual" ? (
        <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
          <EmailEditor
            ref={emailEditorRef}
            minHeight="580px"
            onReady={handleVisualEditorReady}
            options={{
              appearance: {
                theme: resolvedTheme === "dark" ? "dark" : "modern_light",
              },
            }}
          />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <div
            className={
              studioState.mobileTab === "preview"
                ? "hidden lg:block"
                : "bg-card overflow-hidden rounded-2xl border shadow-xs"
            }
          >
            <MonacoEditor
              value={values.htmlContent}
              onChange={(val) => methods.setValue("htmlContent", val ?? "", { shouldDirty: true })}
              height="540px"
            />
          </div>
          <div
            className={
              studioState.mobileTab === "editor"
                ? "hidden lg:block"
                : "bg-card overflow-hidden rounded-2xl border p-4 shadow-xs"
            }
          >
            <DevicePreview
              htmlContent={values.htmlContent}
              subject={values.subject}
              senderName={values.senderName}
              fromEmail={values.fromEmail}
              replyTo={values.replyTo}
              bodyMaxHeight="440px"
            />
          </div>
        </div>
      )}

      {/* Variables Sheet */}
      <Sheet open={tools.variables} onOpenChange={(o) => setTools((t) => ({ ...t, variables: o }))}>
        <SheetContent className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Merge Variables</SheetTitle>
          </SheetHeader>
          <div className="mt-4">
            <VariableHelper onInsert={handleInsertVariable} />
          </div>
        </SheetContent>
      </Sheet>

      {/* Version History Sheet */}
      <Sheet open={tools.versions} onOpenChange={(o) => setTools((t) => ({ ...t, versions: o }))}>
        <SheetContent className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Version History</SheetTitle>
          </SheetHeader>
          <div className="mt-4 space-y-3">
            {versionsQuery.isLoading ? (
              <div className="flex items-center gap-2 text-sm">
                <Spinner className="size-4" /> Loading versions...
              </div>
            ) : (versionsQuery.data ?? []).length === 0 ? (
              <p className="text-muted-foreground text-sm">No previous versions found.</p>
            ) : (
              (versionsQuery.data ?? []).map((v) => (
                <div key={v.id} className="space-y-2 rounded-xl border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Version {v.versionNumber}</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={rollbackMutation.isPending}
                      onClick={() => rollbackMutation.mutate(v.versionNumber)}
                      className="gap-1.5"
                    >
                      <RotateCcwIcon className="size-3.5" /> Restore
                    </Button>
                  </div>
                  <p className="text-muted-foreground text-xs">{v.subject}</p>
                  {v.changelog ? (
                    <p className="text-muted-foreground text-xs">{v.changelog}</p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Test Send Dialog */}
      <Dialog open={tools.testSend} onOpenChange={(o) => setTools((t) => ({ ...t, testSend: o }))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Test Email</DialogTitle>
            <DialogDescription>
              Send a live test render of <strong>{initialTemplate?.name}</strong>.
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
            <Button
              type="button"
              variant="outline"
              onClick={() => setTools((t) => ({ ...t, testSend: false }))}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={testSendMutation.isPending || !testEmail.trim()}
              onClick={() => testSendMutation.mutate()}
            >
              {testSendMutation.isPending ? "Sending..." : "Send Test"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </FormWrapper>
  );
}
