"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useFieldArray, useForm } from "react-hook-form";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { ErrorState } from "@/components/molecules/error-state";
import {
  ControlledInput,
  ControlledSelect,
  ControlledTextarea,
  FormWrapper,
} from "@/components/molecules/forms";
import { ResourceFormLayout } from "@/components/organisms/resource-form-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { ROUTES } from "@/config/routes";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { useCan, usePermission } from "@/lib/auth/capabilities";
import { useTenantHref } from "@/lib/tenancy";

import {
  useCreateTemplateMutation,
  useUpdateTemplateMutation,
  whatsAppTemplateQueryOptions,
} from "../queries";
import { createTemplateSchema, type CreateTemplateFormValues } from "../schemas";
import type { WhatsAppTemplate } from "../types";

export function WhatsAppTemplateFormPage({ templateId }: { templateId?: string }) {
  const query = useQuery({
    ...whatsAppTemplateQueryOptions(templateId ?? ""),
    enabled: Boolean(templateId),
  });
  const canWrite = usePermission(TENANT_PERMISSIONS.WHATSAPP_TEMPLATE_WRITE);
  const create = useCan("whatsapp-templates", "create");
  const update = useCan("whatsapp-templates", "update");
  const account = useCan("whatsapp-accounts", "read");
  if (!canWrite || (!templateId && (!create || !account)) || (templateId && !update))
    return (
      <AccessRestrictedState description="You do not have permission to manage WhatsApp templates." />
    );
  if (templateId && query.isLoading) return <Skeleton className="h-120 w-full" />;
  if (query.error)
    return query.error instanceof ApiError && query.error.status === 403 ? (
      <AccessRestrictedState description="You do not have permission to manage WhatsApp templates." />
    ) : (
      <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
    );
  if (
    templateId &&
    (!query.data ||
      query.data.canUpdate !== true ||
      ["PENDING", "SUBMITTED"].includes(query.data.status))
  )
    return <AccessRestrictedState description="This template cannot currently be edited." />;
  return <TemplateEditor key={templateId ?? "new"} template={query.data} />;
}

function TemplateEditor({ template }: { template?: WhatsAppTemplate | null }) {
  const router = useRouter();
  const href = useTenantHref();
  const back = `${href(ROUTES.TENANT_PATHS.SETTINGS_WHATSAPP)}?tab=templates`;
  const create = useCreateTemplateMutation();
  const update = useUpdateTemplateMutation();
  const header = template?.components?.find((item) => item.type === "HEADER");
  const form = useForm<CreateTemplateFormValues>({
    resolver: zodResolver(createTemplateSchema),
    defaultValues: {
      name: template?.name ?? "",
      category: template?.category ?? "UTILITY",
      language: template?.language ?? "en",
      headerType: header?.format === "LOCATION" ? "NONE" : (header?.format ?? "NONE"),
      headerText: header?.text ?? "",
      bodyText: template?.components?.find((item) => item.type === "BODY")?.text ?? "",
      footerText: template?.components?.find((item) => item.type === "FOOTER")?.text ?? "",
      buttons:
        template?.components
          ?.find((item) => item.type === "BUTTONS")
          ?.buttons?.map((button) => ({
            type: button.type === "OTP" ? "QUICK_REPLY" : button.type,
            text: button.text,
            value: button.url ?? button.phone_number ?? "",
          })) ?? [],
    },
  });
  const buttons = useFieldArray({ control: form.control, name: "buttons" });
  const values = form.watch();
  const pending = create.isPending || update.isPending;
  const save = async (input: CreateTemplateFormValues) => {
    const components: Record<string, unknown>[] = [];
    if (input.headerType !== "NONE")
      components.push({
        type: "HEADER",
        format: input.headerType,
        ...(input.headerType === "TEXT" ? { text: input.headerText } : {}),
      });
    components.push({ type: "BODY", text: input.bodyText });
    if (input.footerText) components.push({ type: "FOOTER", text: input.footerText });
    if (input.buttons?.length)
      components.push({
        type: "BUTTONS",
        buttons: input.buttons.map((button) => ({
          type: button.type,
          text: button.text,
          ...(button.type === "URL"
            ? { url: button.value }
            : button.type === "PHONE_NUMBER"
              ? { phone_number: button.value }
              : {}),
        })),
      });
    try {
      if (template)
        await update.mutateAsync({
          id: template.id,
          data: { category: input.category, components },
        });
      else
        await create.mutateAsync({
          name: input.name,
          category: input.category,
          language: input.language,
          components,
        });
      form.reset(input);
      router.push(back);
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    }
  };
  return (
    <FormWrapper methods={form} onSubmit={save} className="space-y-6">
      <Button asChild variant="ghost">
        <Link href={back}>
          <ArrowLeft className="size-4" />
          Back to templates
        </Link>
      </Button>
      <div>
        <h1 className="text-2xl font-bold text-balance">
          {template ? "Edit template" : "Create WhatsApp template"}
        </h1>
        <p className="text-muted-foreground text-sm">
          Draft and preview your message before submitting it to Meta for approval.
        </p>
      </div>
      {form.formState.errors.root?.message && (
        <p role="alert" className="text-destructive">
          {form.formState.errors.root.message}
        </p>
      )}
      <ResourceFormLayout
        footer={
          <>
            <Button asChild variant="outline">
              <Link href={back}>Cancel</Link>
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save draft"}
            </Button>
          </>
        }
        aside={
          <Card>
            <CardHeader>
              <CardTitle>Mobile preview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-muted border-border/80 mx-auto flex min-h-100 w-full max-w-70 flex-col overflow-hidden rounded-4xl border-4">
                <div className="bg-primary text-primary-foreground p-4 text-sm font-semibold">
                  Your business
                </div>
                <div className="flex-1 space-y-2 p-3">
                  <div className="bg-card space-y-2 rounded-2xl border p-3 text-sm">
                    {values.headerType === "TEXT" && (
                      <p className="font-bold">{values.headerText}</p>
                    )}
                    {!["NONE", "TEXT"].includes(values.headerType) && (
                      <div className="bg-muted rounded-xl p-4">{values.headerType} header</div>
                    )}
                    <p className="whitespace-pre-wrap">
                      {values.bodyText || "Your message preview"}
                    </p>
                    <p className="text-muted-foreground text-xs">{values.footerText}</p>
                  </div>
                  {values.buttons?.map((button, index) => (
                    <div
                      key={index}
                      className="bg-card text-primary rounded-xl border p-2 text-center text-sm"
                    >
                      {button.text || "Button"}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        }
      >
        <Card>
          <CardHeader>
            <CardTitle>Template details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <ControlledInput
              name="name"
              label="Template name"
              disabled={Boolean(template) || pending}
              required
            />
            <ControlledSelect
              name="category"
              label="Category"
              options={["UTILITY", "MARKETING", "AUTHENTICATION"].map((value) => ({
                value,
                label: value,
              }))}
              returnPrimitiveValue
              disabled={pending}
            />
            <ControlledInput
              name="language"
              label="Language code"
              placeholder="en_US"
              disabled={Boolean(template) || pending}
              required
            />
            <ControlledSelect
              name="headerType"
              label="Header"
              options={["NONE", "TEXT", "IMAGE", "DOCUMENT", "VIDEO"].map((value) => ({
                value,
                label: value,
              }))}
              returnPrimitiveValue
              disabled={pending}
            />
            {values.headerType === "TEXT" && (
              <ControlledInput name="headerText" label="Header text" disabled={pending} />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Message</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <ControlledTextarea
              name="bodyText"
              label="Message body"
              rows={8}
              disabled={pending}
              required
            />
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => {
                const numbers = [...(values.bodyText?.matchAll(/\{\{(\d+)\}\}/g) ?? [])].map(
                  (match) => Number(match[1]),
                );
                form.setValue("bodyText", `${values.bodyText}{{${Math.max(0, ...numbers) + 1}}}`, {
                  shouldDirty: true,
                });
              }}
            >
              Insert variable
            </Button>
            <ControlledInput name="footerText" label="Footer (optional)" disabled={pending} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Interactive buttons</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {buttons.fields.map((field, index) => (
              <div key={field.id} className="grid gap-3 rounded-xl border p-3 sm:grid-cols-2">
                <ControlledSelect
                  name={`buttons.${index}.type`}
                  label="Button type"
                  options={["QUICK_REPLY", "URL", "PHONE_NUMBER"].map((value) => ({
                    value,
                    label: value,
                  }))}
                  returnPrimitiveValue
                  disabled={pending}
                />
                <ControlledInput
                  name={`buttons.${index}.text`}
                  label="Button label"
                  maxLength={25}
                  disabled={pending}
                  required
                />
                {values.buttons?.[index]?.type !== "QUICK_REPLY" && (
                  <ControlledInput
                    name={`buttons.${index}.value`}
                    label={values.buttons?.[index]?.type === "URL" ? "Website URL" : "Phone number"}
                    disabled={pending}
                    required
                  />
                )}
                <Button
                  type="button"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => buttons.remove(index)}
                >
                  <Trash2 className="size-4" />
                  Remove button
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              disabled={pending || buttons.fields.length >= 10}
              onClick={() => buttons.append({ type: "QUICK_REPLY", text: "", value: "" })}
            >
              <Plus className="size-4" />
              Add button
            </Button>
          </CardContent>
        </Card>
      </ResourceFormLayout>
    </FormWrapper>
  );
}
