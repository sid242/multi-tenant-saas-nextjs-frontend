"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { BanIcon, MegaphoneIcon, PlayIcon, PlusIcon, UsersIcon } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import {
  ControlledDatePicker,
  ControlledInput,
  ControlledSelect,
  ControlledTextarea,
  FormWrapper,
} from "@/components/molecules/forms";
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
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { hasTenantPermission, useTenantContext } from "@/features/tenants";
import { getErrorMessage } from "@/lib/api/errors";
import { useCan } from "@/lib/auth/capabilities";
import { formatDate, formatDateOnly } from "@/lib/format";

import {
  useCancelCampaignMutation,
  useCreateCampaignMutation,
  useScheduleCampaignMutation,
  whatsAppCampaignsQueryOptions,
  whatsAppPhoneNumbersQueryOptions,
  whatsAppTemplatesQueryOptions,
} from "../queries";
import {
  createCampaignSchema,
  scheduleCampaignFormSchema,
  splitCampaignRecipients,
  type CreateCampaignFormValues,
} from "../schemas";
import type { WhatsAppCampaign } from "../types";

const DEFAULT_SENDER = "default";

/** Renders the WhatsApp campaigns tab component. */
export function WhatsAppCampaignsTab() {
  const [dialog, setDialog] = useState<
    { kind: "create" } | { kind: "schedule"; id: string } | null
  >(null);
  const { data: context } = useTenantContext();
  const createAllowed = useCan("whatsapp-campaigns", "create");
  const manageAllowed = useCan("whatsapp-campaigns", "manage");
  const templatesAllowed = useCan("whatsapp-templates", "read");
  const accountAllowed = useCan("whatsapp-accounts", "read");
  const contactsAllowed = useCan("whatsapp-contacts", "read");
  const canCreate =
    createAllowed &&
    accountAllowed &&
    contactsAllowed &&
    hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.WHATSAPP_CONTACT_READ) &&
    templatesAllowed &&
    hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.WHATSAPP_CAMPAIGN_WRITE) &&
    hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.WHATSAPP_TEMPLATE_READ);
  const canSelectSender = hasTenantPermission(
    context?.permissions,
    TENANT_PERMISSIONS.WHATSAPP_PHONE_NUMBER_READ,
  );
  const canManage =
    manageAllowed &&
    hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.WHATSAPP_CAMPAIGN_MANAGE);
  const createOpen = dialog?.kind === "create" && canCreate;
  const createForm = useForm<CreateCampaignFormValues>({
    resolver: zodResolver(createCampaignSchema),
    defaultValues: { name: "", templateId: "", phoneNumberId: DEFAULT_SENDER, recipients: "" },
  });
  const templateId = useWatch({ control: createForm?.control, name: "templateId" });

  const {
    data: campaigns = [],
    isLoading,
    isError,
    refetch,
  } = useQuery(whatsAppCampaignsQueryOptions());
  const scheduleOpen =
    dialog?.kind === "schedule" &&
    canManage &&
    campaigns?.some((campaign) => campaign?.id === dialog?.id && campaign?.canManage === true);
  const templatesQuery = useQuery({
    ...whatsAppTemplatesQueryOptions({ status: "APPROVED" }),
    enabled: createOpen,
  });
  const phoneNumbersQuery = useQuery({
    ...whatsAppPhoneNumbersQueryOptions(),
    enabled: createOpen && canSelectSender,
  });
  const templateOptions =
    templatesQuery?.data?.items?.map((template) => ({
      label: `${template?.name} (${template?.category})`,
      value: template?.id,
    })) ?? [];
  const accountId = templatesQuery?.data?.items?.find(
    (template) => template?.id === templateId,
  )?.businessAccountId;
  const senderOptions = [
    { label: "Use default sending number", value: DEFAULT_SENDER },
    ...(phoneNumbersQuery?.data
      ?.filter((phone) => phone?.isEnabled && phone?.businessAccountId === accountId)
      ?.map((phone) => ({
        label: phone?.displayPhoneNumber,
        value: phone?.phoneNumberId,
      })) ?? []),
  ];

  const createMutation = useCreateCampaignMutation();
  const scheduleMutation = useScheduleCampaignMutation();
  const cancelMutation = useCancelCampaignMutation();
  const scheduleForm = useForm({
    resolver: zodResolver(scheduleCampaignFormSchema),
    defaultValues: { scheduledAt: "" },
  });

  const createCampaign = async (values: CreateCampaignFormValues) => {
    if (!canCreate) return;
    try {
      await createMutation.mutateAsync({
        name: values?.name,
        templateId: values?.templateId,
        phoneNumberId:
          canSelectSender && values?.phoneNumberId !== DEFAULT_SENDER
            ? values?.phoneNumberId
            : undefined,
        recipients: splitCampaignRecipients(values?.recipients).map((phoneNumber) => ({
          phoneNumber,
        })),
      });
      setDialog(null);
    } catch (error) {
      createForm.setError("root", { message: getErrorMessage(error) });
    }
  };

  const scheduleCampaign = async ({ scheduledAt }: { scheduledAt: string }) => {
    if (dialog?.kind !== "schedule" || !scheduleOpen) return;
    try {
      await scheduleMutation.mutateAsync({
        id: dialog?.id,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
      });
      setDialog(null);
    } catch (error) {
      scheduleForm.setError("root", { message: getErrorMessage(error) });
    }
  };

  const getStatusBadge = (status: WhatsAppCampaign["status"]) => {
    switch (status) {
      case "COMPLETED":
        return (
          <Badge
            variant="outline"
            className="border-success bg-success/10 text-success dark:bg-success/10"
          >
            Completed
          </Badge>
        );
      case "SENDING":
        return (
          <Badge variant="outline" className="border-info bg-info/10 text-info dark:bg-info/10">
            Sending
          </Badge>
        );
      case "SCHEDULED":
        return (
          <Badge
            variant="outline"
            className="border-primary bg-primary/10 text-primary dark:bg-primary/10"
          >
            Scheduled
          </Badge>
        );
      case "DRAFT":
        return (
          <Badge variant="outline" className="border-muted text-muted-foreground">
            Draft
          </Badge>
        );
      case "CANCELLED":
        return (
          <Badge
            variant="outline"
            className="border-destructive bg-destructive/10 text-destructive dark:bg-destructive/10"
          >
            Cancelled
          </Badge>
        );
      case "FAILED":
        return (
          <Badge
            variant="outline"
            className="border-destructive bg-destructive/10 text-destructive dark:bg-destructive/10"
          >
            Failed
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>WhatsApp Broadcast Campaigns</CardTitle>
            <CardDescription>
              Launch marketing and promotional announcements to opted-in customers using approved
              WhatsApp templates.
            </CardDescription>
          </div>
          {canCreate && (
            <Button
              onClick={() => {
                createForm.reset();
                setDialog({ kind: "create" });
              }}
              className="gap-1.5"
            >
              <PlusIcon className="h-4 w-4" />
              Create Campaign
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {cancelMutation?.isError && (
            <p role="alert" className="text-destructive mb-4 text-sm">
              {getErrorMessage(cancelMutation?.error)}
            </p>
          )}
          {isError ? (
            <div role="alert" className="space-y-3 p-6 text-center text-sm">
              <p>Could not load campaigns.</p>
              <Button type="button" variant="outline" onClick={() => void refetch()}>
                Try again
              </Button>
            </div>
          ) : isLoading ? (
            <div className="text-muted-foreground p-8 text-center text-sm">
              Loading broadcast campaigns...
            </div>
          ) : campaigns.length === 0 ? (
            <div className="text-muted-foreground rounded-lg border border-dashed p-8 text-center text-sm">
              <MegaphoneIcon className="text-muted-foreground/50 mx-auto mb-2 h-8 w-8" />
              No campaigns created yet.
            </div>
          ) : (
            <DataTable
              label="whatsapp campaigns tab"
              rows={campaigns}
              getRowId={(camp) => camp.id ?? ""}
              loading={false}
              emptyState={null}
              columns={[
                {
                  id: "column-0",
                  heading: <>Campaign Name</>,
                  className: "font-medium",
                  cell: (camp: WhatsAppCampaign) => {
                    return <>{camp.name}</>;
                  },
                },
                {
                  id: "column-1",
                  heading: <>Status</>,
                  cell: (camp: WhatsAppCampaign) => {
                    return <>{getStatusBadge(camp.status)}</>;
                  },
                },
                {
                  id: "column-2",
                  heading: <>Recipients</>,
                  cell: (camp: WhatsAppCampaign) => {
                    return (
                      <>
                        <div className="flex items-center gap-1 text-sm font-medium">
                          <UsersIcon className="text-muted-foreground h-3.5 w-3.5" />
                          <span>{camp.totalRecipients}</span>
                        </div>
                      </>
                    );
                  },
                },
                {
                  id: "column-3",
                  heading: <>Accepted</>,
                  className: "text-muted-foreground",
                  cell: (camp: WhatsAppCampaign) => {
                    return <>{camp.acceptedCount}</>;
                  },
                },
                {
                  id: "column-4",
                  heading: <>Delivered</>,
                  className: "text-muted-foreground",
                  cell: (camp: WhatsAppCampaign) => {
                    return <>{camp.deliveredCount}</>;
                  },
                },
                {
                  id: "column-5",
                  heading: <>Read</>,
                  className: "font-medium text-info",
                  cell: (camp: WhatsAppCampaign) => {
                    return <>{camp.readCount}</>;
                  },
                },
                {
                  id: "column-6",
                  heading: <>Failed</>,
                  className: "text-destructive",
                  cell: (camp: WhatsAppCampaign) => {
                    return <>{camp.failedCount}</>;
                  },
                },
                {
                  id: "column-7",
                  heading: <>Scheduled / Created</>,
                  className: "text-muted-foreground text-xs",
                  cell: (camp: WhatsAppCampaign) => {
                    return (
                      <>
                        {camp.scheduledAt
                          ? `Scheduled: ${formatDate(camp.scheduledAt)}`
                          : formatDateOnly(camp.createdAt)}
                      </>
                    );
                  },
                },
                ...(canManage
                  ? [
                      {
                        id: "column-8",
                        heading: <>Actions</>,
                        className: "space-x-2 text-right",
                        cell: (camp: WhatsAppCampaign) => {
                          return (
                            <>
                              {camp?.canManage === true && camp.status === "DRAFT" && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    scheduleForm.reset();
                                    setDialog({ kind: "schedule", id: camp.id });
                                  }}
                                  className="h-8 gap-1"
                                >
                                  <PlayIcon className="h-3.5 w-3.5" />
                                  Launch / Schedule
                                </Button>
                              )}
                              {camp?.canManage === true &&
                                (camp.status === "SCHEDULED" || camp.status === "DRAFT") && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    disabled={cancelMutation?.isPending}
                                    onClick={() => cancelMutation.mutate(camp.id)}
                                    className="text-destructive hover:text-destructive h-8 gap-1"
                                  >
                                    <BanIcon className="h-3.5 w-3.5" />
                                    Cancel
                                  </Button>
                                )}
                            </>
                          );
                        },
                      },
                    ]
                  : []),
              ]}
            />
          )}
        </CardContent>
      </Card>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          if (!open && !createMutation?.isPending) setDialog(null);
        }}
      >
        <DialogContent className="sm:max-w-140">
          <DialogHeader>
            <DialogTitle>Create Broadcast Campaign</DialogTitle>
            <DialogDescription>
              Choose an approved template and enter the recipients for this draft.
            </DialogDescription>
          </DialogHeader>
          <FormWrapper methods={createForm} onSubmit={createCampaign}>
            <ControlledInput name="name" label="Campaign name" required />
            <ControlledSelect
              name="templateId"
              label="Approved WhatsApp template"
              options={templateOptions}
              returnPrimitiveValue
              isClearable={false}
              handleChange={() => createForm.resetField("phoneNumberId")}
              required
            />
            {templatesQuery?.isError && (
              <p role="alert" className="text-destructive text-sm">
                Could not load approved templates.
              </p>
            )}
            {templatesQuery?.isSuccess && templateOptions?.length === 0 && (
              <p className="text-muted-foreground text-sm">No approved templates are available.</p>
            )}
            {canSelectSender && (
              <ControlledSelect
                name="phoneNumberId"
                label="Sending phone number"
                options={senderOptions}
                returnPrimitiveValue
                isClearable={false}
              />
            )}
            <ControlledTextarea
              name="recipients"
              label="Recipient phone numbers"
              rows={5}
              description="Include each country code. Separate numbers by commas or new lines."
              required
            />
            {createForm?.formState?.errors?.root?.message && (
              <p role="alert" className="text-destructive text-sm">
                {createForm?.formState?.errors?.root?.message}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={createMutation?.isPending}
                onClick={() => setDialog(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMutation?.isPending || templateOptions.length === 0}
              >
                Create Campaign
              </Button>
            </DialogFooter>
          </FormWrapper>
        </DialogContent>
      </Dialog>

      <Dialog
        open={scheduleOpen}
        onOpenChange={(open) => {
          if (!open && !scheduleMutation?.isPending) setDialog(null);
        }}
      >
        <DialogContent className="sm:max-w-105">
          <DialogHeader>
            <DialogTitle>Launch or Schedule Campaign</DialogTitle>
            <DialogDescription>
              Enter a time in your local timezone or leave it empty to send now.
            </DialogDescription>
          </DialogHeader>
          <FormWrapper methods={scheduleForm} onSubmit={scheduleCampaign}>
            <ControlledDatePicker name="scheduledAt" label="Scheduled time" includeTime />
            {scheduleForm?.formState?.errors?.root?.message && (
              <p role="alert" className="text-destructive text-sm">
                {scheduleForm?.formState?.errors?.root?.message}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={scheduleMutation?.isPending}
                onClick={() => setDialog(null)}
              >
                Back
              </Button>
              <Button type="submit" disabled={scheduleMutation?.isPending}>
                Confirm
              </Button>
            </DialogFooter>
          </FormWrapper>
        </DialogContent>
      </Dialog>
    </div>
  );
}
