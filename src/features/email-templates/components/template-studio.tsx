"use client";

import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeftIcon,
  CodeIcon,
  EyeIcon,
  FileCodeIcon,
  LayoutTemplateIcon,
  SaveIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import type { EditorRef } from "react-email-editor";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledInput, ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { ROUTES } from "@/config/routes";
import { getErrorMessage } from "@/lib/api/errors";
import { useCan, usePermission } from "@/lib/auth/capabilities";
import { useTenantHref } from "@/lib/tenancy";

import { CATEGORY_SELECT_OPTIONS, DEFAULT_STARTER_HTML, STATUS_SELECT_OPTIONS } from "../constants";
import { useCreateEmailTemplate, useUpdateEmailTemplate } from "../queries";
import type { CreateEmailTemplateInput, EmailTemplate } from "../types";
import { DevicePreview } from "./device-preview";
import { TestSendDialog } from "./test-send-dialog";
import { VariableHelper } from "./variable-helper";

// Dynamically import Monaco Editor without SSR
const MonacoEditor = dynamic(
  () => import("./monaco-code-editor").then((mod) => mod.MonacoCodeEditor),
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

// Dynamically import Unlayer React Email Editor without SSR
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

export interface TemplateStudioProps {
  initialTemplate?: EmailTemplate | null;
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

/** Renders the template studio component. */
export function TemplateStudio({ initialTemplate }: TemplateStudioProps) {
  const router = useRouter();
  const tenantHref = useTenantHref();
  const { resolvedTheme } = useTheme();

  const isEditing = Boolean(initialTemplate?.id);
  const [tools, setTools] = useState({ variables: false, testSend: false });
  const sendPolicy = useCan("email-templates", "send");
  const sendPermission = usePermission(TENANT_PERMISSIONS.EMAIL_TEMPLATES_WRITE);

  const [studioState, setStudioState] = useState<{
    editorMode: "code" | "visual";
    mobileTab: "editor" | "preview";
  }>({ editorMode: initialTemplate?.designJson ? "visual" : "code", mobileTab: "editor" });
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

  const createMutation = useCreateEmailTemplate({
    onSuccess: () => {
      router.push(tenantHref(ROUTES.TENANT_PATHS.EMAIL_TEMPLATES));
    },
  });

  const updateMutation = useUpdateEmailTemplate({
    onSuccess: () => {
      router.push(tenantHref(ROUTES.TENANT_PATHS.EMAIL_TEMPLATES));
    },
  });

  const isSaving =
    methods.formState.isSubmitting || createMutation.isPending || updateMutation.isPending;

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
          ? await Promise.race([
              new Promise<UnlayerExportData>((resolve) =>
                emailEditorRef.current?.editor?.exportHtml(resolve),
              ),
              new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
            ])
          : null;
      const payload: CreateEmailTemplateInput = {
        ...input,
        slug: input.slug || undefined,
        fromEmail: input.fromEmail || undefined,
        replyTo: input.replyTo || undefined,
        htmlContent: visual?.html ?? input.htmlContent,
        designJson: visual?.design,
      };
      if (isEditing && initialTemplate?.id)
        await updateMutation.mutateAsync({ id: initialTemplate.id, data: payload });
      else await createMutation.mutateAsync(payload);
      methods.reset(input);
    } catch (error) {
      methods.setError("root", { message: getErrorMessage(error) });
    }
  };

  const mergeTagCount = useMemo(() => {
    return values.htmlContent.match(/\{\{([a-zA-Z0-9_]+)\}\}/g)?.length || 0;
  }, [values.htmlContent]);

  return (
    <FormWrapper
      methods={methods}
      onSubmit={handleSubmit}
      className="flex min-h-[calc(100vh-8rem)] flex-col space-y-4"
    >
      {/* Top Header & Sticky Navigation Bar */}
      <div className="border-border bg-card/95 supports-[backdrop-filter]:bg-card/80 sticky top-0 z-20 flex flex-col justify-between gap-3 rounded-lg border p-3 shadow-xs backdrop-blur-md sm:flex-row sm:items-center sm:px-4 sm:py-3">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            asChild
            title="Back to Templates"
          >
            <Link href={tenantHref(ROUTES.TENANT_PATHS.EMAIL_TEMPLATES)}>
              <ArrowLeftIcon className="size-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-foreground text-base font-semibold tracking-tight sm:text-lg">
                {isEditing ? `Edit: ${initialTemplate?.name}` : "Create Email Template"}
              </h1>
              <span className="bg-primary/10 text-primary border-primary/20 hidden rounded-full border px-2 py-0.5 text-xs font-medium sm:inline-block">
                Studio
              </span>
            </div>
            <p className="text-muted-foreground text-xs">
              {isEditing
                ? `Updating template identifier /${initialTemplate?.slug ?? ""}`
                : "Author responsive marketing & transactional templates with live preview"}
            </p>
          </div>
        </div>

        {/* Action Controls & Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setTools((state) => ({ ...state, variables: true }))}
          >
            Merge variables
          </Button>
          {initialTemplate?.canSend && sendPolicy && sendPermission && (
            <Button
              type="button"
              variant="outline"
              disabled={isSaving || methods.formState.isDirty}
              title={
                methods.formState.isDirty
                  ? "Save changes before sending a test"
                  : "Send the saved template"
              }
              onClick={() => setTools((state) => ({ ...state, testSend: true }))}
            >
              Test send
            </Button>
          )}
          {/* Editor Mode Switcher */}
          <div className="border-border/80 bg-muted/50 flex items-center rounded-xl border p-1 shadow-xs">
            <Button
              type="button"
              variant={studioState.editorMode === "code" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setStudioState((prev) => ({ ...prev, editorMode: "code" }))}
              className="h-7.5 gap-1 rounded-lg px-2.5 text-xs font-medium"
            >
              <CodeIcon className="size-3.5" />
              <span className="hidden sm:inline">Monaco Code</span>
              <span className="sm:hidden">Code</span>
            </Button>
            <Button
              type="button"
              variant={studioState.editorMode === "visual" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setStudioState((prev) => ({ ...prev, editorMode: "visual" }))}
              className="h-7.5 gap-1 rounded-lg px-2.5 text-xs font-medium"
            >
              <LayoutTemplateIcon className="size-3.5" />
              <span className="hidden sm:inline">Visual Builder</span>
              <span className="sm:hidden">Visual</span>
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="border-border/80 h-9 rounded-xl text-xs"
            onClick={() => router.push(tenantHref(ROUTES.TENANT_PATHS.EMAIL_TEMPLATES))}
            disabled={isSaving}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            size="sm"
            disabled={isSaving || !values.name.trim() || !values.subject.trim()}
            className="h-9 gap-1.5 rounded-xl px-3.5 text-xs shadow-xs"
          >
            {isSaving ? (
              <>
                <Spinner className="size-3.5" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <SaveIcon className="size-3.5" />
                <span>{isEditing ? "Save Changes" : "Create Template"}</span>
              </>
            )}
          </Button>
        </div>
      </div>

      <p role="status" className="text-muted-foreground text-xs">
        {isSaving
          ? "Saving changes…"
          : methods.formState.isDirty
            ? "Unsaved changes"
            : "All changes saved"}
      </p>
      {methods.formState.errors.root?.message && (
        <p role="alert" className="text-destructive text-sm">
          {methods.formState.errors.root.message}
        </p>
      )}
      <div className="bg-card border-border/80 grid gap-4 rounded-2xl border p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-3">
        <ControlledInput name="name" label="Template name" disabled={isSaving} required />
        <ControlledInput name="slug" label="Slug (unique ID)" disabled={isSaving} />
        <ControlledInput name="subject" label="Email subject" disabled={isSaving} required />
        <ControlledInput name="senderName" label="Sender name" disabled={isSaving} />
        <ControlledInput name="fromEmail" label="From email" type="email" disabled={isSaving} />
        <ControlledInput name="replyTo" label="Reply-to email" type="email" disabled={isSaving} />
        <ControlledSelect
          name="category"
          label="Category"
          options={CATEGORY_SELECT_OPTIONS.map((option) => ({ ...option }))}
          returnPrimitiveValue
          disabled={isSaving}
        />
        <ControlledSelect
          name="status"
          label="Status"
          options={STATUS_SELECT_OPTIONS.map((option) => ({ ...option }))}
          returnPrimitiveValue
          disabled={isSaving}
        />
        <ControlledInput name="description" label="Internal notes" disabled={isSaving} />
      </div>

      {/* Mobile / Tablet Segmented Switcher (Visible on < xl screens) */}
      <div className="xl:hidden">
        <Tabs
          value={studioState.mobileTab}
          onValueChange={(v) =>
            setStudioState((prev) => ({ ...prev, mobileTab: v as "editor" | "preview" }))
          }
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2 rounded-xl">
            <TabsTrigger value="editor" className="gap-1.5 rounded-lg text-xs">
              <FileCodeIcon className="size-3.5" />
              <span>Editor Workspace</span>
            </TabsTrigger>
            <TabsTrigger value="preview" className="gap-1.5 rounded-lg text-xs">
              <EyeIcon className="size-3.5" />
              <span>Live Preview</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Main Workspace Area (Responsive: Tabbed on < xl, split-screen on xl+) */}
      <div className="min-w-0 flex-1">
        {/* Desktop View: Side-by-Side (6/7 cols editor, 6/5 cols preview) */}
        <div className="hidden xl:grid xl:grid-cols-12 xl:gap-4">
          {/* Left Column: Variable Helper + Editor (Code or Visual) */}
          <div
            className={`flex min-w-0 flex-col space-y-3 ${
              studioState.editorMode === "code" ? "xl:col-span-6 2xl:col-span-7" : "xl:col-span-12"
            }`}
          >
            <VariableHelper onInsert={handleInsertVariable} />

            {studioState.editorMode === "code" ? (
              <div className="border-border/80 bg-card flex flex-col overflow-hidden rounded-2xl border shadow-xs">
                <div className="border-border/80 bg-muted/40 flex items-center justify-between border-b px-3.5 py-2.5 text-xs">
                  <div className="text-muted-foreground flex items-center gap-1.5 font-medium">
                    <CodeIcon className="text-primary size-3.5" />
                    <span>HTML &amp; Liquid Template Source</span>
                  </div>
                  <span className="text-muted-foreground font-mono text-xs">
                    {values.htmlContent.length} chars • {mergeTagCount} variables
                  </span>
                </div>
                <div className="h-155 w-full">
                  <MonacoEditor
                    height="100%"
                    language="html"
                    value={values.htmlContent}
                    onChange={(val) =>
                      methods.setValue("htmlContent", val ?? "", { shouldDirty: true })
                    }
                    options={{
                      minimap: { enabled: false },
                      fontSize: 13,
                      lineNumbers: "on",
                      wordWrap: "on",
                      formatOnPaste: true,
                      automaticLayout: true,
                      tabSize: 2,
                    }}
                  />
                </div>
              </div>
            ) : (
              /* Visual Builder in 12-col full width */
              <div className="border-border/80 bg-card flex flex-col overflow-hidden rounded-2xl border shadow-xs">
                <div className="border-border/80 bg-muted/40 flex items-center justify-between border-b px-3.5 py-2.5 text-xs">
                  <div className="text-muted-foreground flex items-center gap-1.5 font-medium">
                    <LayoutTemplateIcon className="text-primary size-3.5" />
                    <span>Unlayer Drag &amp; Drop Visual Builder</span>
                  </div>
                  <span className="text-muted-foreground text-xs">
                    Drag components from right drawer into email canvas
                  </span>
                </div>
                <div className="h-187.5 w-full">
                  <EmailEditor
                    ref={emailEditorRef}
                    onReady={handleVisualEditorReady}
                    minHeight="750px"
                    options={{
                      appearance: { theme: resolvedTheme === "dark" ? "dark" : "modern_light" },
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Live Interactive Device Preview (only in code mode on desktop) */}
          {studioState.editorMode === "code" && (
            <div className="min-w-0 xl:col-span-6 2xl:col-span-5">
              <div className="sticky top-20">
                <DevicePreview
                  htmlContent={values.htmlContent}
                  subject={values.subject}
                  senderName={values.senderName}
                  fromEmail={values.fromEmail}
                  replyTo={values.replyTo}
                  bodyMaxHeight="min-h-145 max-h-160"
                />
              </div>
            </div>
          )}
        </div>

        {/* Mobile / Tablet View: Tab-based full width */}
        <div className="block xl:hidden">
          {studioState.mobileTab === "editor" ? (
            <div className="flex flex-col space-y-3">
              <VariableHelper onInsert={handleInsertVariable} />

              {studioState.editorMode === "code" ? (
                <div className="border-border/80 bg-card flex flex-col overflow-hidden rounded-2xl border shadow-xs">
                  <div className="border-border/80 bg-muted/40 flex items-center justify-between border-b px-3.5 py-2.5 text-xs">
                    <div className="text-muted-foreground flex items-center gap-1.5 font-medium">
                      <CodeIcon className="text-primary size-3.5" />
                      <span>HTML Source</span>
                    </div>
                    <span className="text-muted-foreground font-mono text-xs">
                      {values.htmlContent.length} chars
                    </span>
                  </div>
                  <div className="h-120 w-full">
                    <MonacoEditor
                      height="100%"
                      language="html"
                      value={values.htmlContent}
                      onChange={(val) =>
                        methods.setValue("htmlContent", val ?? "", { shouldDirty: true })
                      }
                      options={{
                        minimap: { enabled: false },
                        fontSize: 12,
                        lineNumbers: "on",
                        wordWrap: "on",
                        formatOnPaste: true,
                        automaticLayout: true,
                        tabSize: 2,
                      }}
                    />
                  </div>
                </div>
              ) : (
                <div className="border-border/80 bg-card flex flex-col overflow-hidden rounded-2xl border shadow-xs">
                  <div className="h-150 w-full">
                    <EmailEditor
                      ref={emailEditorRef}
                      onReady={handleVisualEditorReady}
                      minHeight="600px"
                      options={{
                        appearance: { theme: resolvedTheme === "dark" ? "dark" : "modern_light" },
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="w-full">
              <DevicePreview
                htmlContent={values.htmlContent}
                subject={values.subject}
                senderName={values.senderName}
                fromEmail={values.fromEmail}
                replyTo={values.replyTo}
                bodyMaxHeight="min-h-112.5"
              />
            </div>
          )}
        </div>
      </div>
      <Sheet
        open={tools.variables}
        onOpenChange={(variables) => setTools((state) => ({ ...state, variables }))}
      >
        <SheetContent className="overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Merge variables</SheetTitle>
          </SheetHeader>
          <VariableHelper onInsert={handleInsertVariable} />
        </SheetContent>
      </Sheet>
      <TestSendDialog
        template={initialTemplate ?? null}
        open={tools.testSend}
        onOpenChange={(testSend) => setTools((state) => ({ ...state, testSend }))}
      />
    </FormWrapper>
  );
}
