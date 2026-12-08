"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { CheckIcon, PhoneIcon, ShieldCheckIcon } from "lucide-react";
import { useForm } from "react-hook-form";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { ErrorState } from "@/components/molecules/error-state";
import { ControlledSwitch, FormWrapper } from "@/components/molecules/forms";
import { DataTable } from "@/components/organisms/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { getErrorMessage } from "@/lib/api/errors";
import { useCan, usePermission } from "@/lib/auth/capabilities";

import { useUpdatePhoneNumberMutation, whatsAppPhoneNumbersQueryOptions } from "../queries";
import { phoneNumberSettingsSchema, type PhoneNumberSettingsValues } from "../schemas";
import type { WhatsAppPhoneNumber } from "../types";

/** Renders the WhatsApp phone numbers tab component. */
export function WhatsAppPhoneNumbersTab() {
  const readPermission = usePermission(TENANT_PERMISSIONS.WHATSAPP_PHONE_NUMBER_READ);
  const writePermission = usePermission(TENANT_PERMISSIONS.WHATSAPP_PHONE_NUMBER_MANAGE);
  const readPolicy = useCan("whatsapp-accounts", "read");
  const writePolicy = useCan("whatsapp-accounts", "update");
  const canRead = readPermission && readPolicy;
  const canManage = writePermission && writePolicy;
  const {
    data: numbers = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    ...whatsAppPhoneNumbersQueryOptions(),
    enabled: canRead,
  });

  if (!canRead)
    return <AccessRestrictedState description="You cannot view WhatsApp phone numbers." />;

  if (isLoading) {
    return (
      <Card>
        <CardContent>
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (isError)
    return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Connected WhatsApp Phone Numbers</CardTitle>
        <CardDescription>
          Manage sending numbers, messaging limit tiers, and verified display names.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {numbers.length === 0 ? (
          <div className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
            No phone numbers connected yet. Connect your WhatsApp Business Account first.
          </div>
        ) : (
          <DataTable
            label="whatsapp phone numbers tab"
            rows={numbers}
            getRowId={(phone) => phone.id ?? ""}
            loading={false}
            emptyState={null}
            columns={[
              {
                id: "column-0",
                heading: <>Phone Number</>,
                className: "font-medium",
                cell: (phone) => {
                  return (
                    <>
                      <div className="flex items-center gap-2">
                        <PhoneIcon className="text-muted-foreground h-4 w-4" />
                        <span>{phone.displayPhoneNumber}</span>
                      </div>
                    </>
                  );
                },
              },
              {
                id: "column-1",
                heading: <>Verified Display Name</>,
                cell: (phone) => {
                  return (
                    <>
                      <div className="flex items-center gap-1.5">
                        <span>{phone.verifiedName || "N/A"}</span>
                        {phone.verifiedName && (
                          <ShieldCheckIcon className="text-success h-3.5 w-3.5" />
                        )}
                      </div>
                    </>
                  );
                },
              },
              {
                id: "column-2",
                heading: <>Phone Number ID</>,
                className: "text-muted-foreground font-mono text-xs",
                cell: (phone) => {
                  return <>{phone.phoneNumberId}</>;
                },
              },
              {
                id: "column-3",
                heading: <>Quality Rating</>,
                cell: (phone) => {
                  return (
                    <>
                      <Badge
                        variant="outline"
                        className={
                          phone.qualityRating === "GREEN"
                            ? "border-success text-success"
                            : phone.qualityRating === "YELLOW"
                              ? "border-warning text-warning"
                              : "border-muted text-muted-foreground"
                        }
                      >
                        {phone.qualityRating || "UNKNOWN"}
                      </Badge>
                    </>
                  );
                },
              },
              {
                id: "column-4",
                heading: <>Messaging Limit</>,
                className: "text-muted-foreground text-xs",
                cell: (phone) => {
                  return <>{phone.messagingLimit || "TIER_1K"}</>;
                },
              },
              {
                id: "column-5",
                heading: <>Settings</>,
                cell: (phone) => {
                  return (
                    <>
                      <PhoneManagementCells
                        phone={phone}
                        canManage={canManage && phone?.canManage === true}
                      />
                    </>
                  );
                },
              },
            ]}
          />
        )}
      </CardContent>
    </Card>
  );
}

function PhoneManagementCells({
  phone,
  canManage,
}: {
  phone: WhatsAppPhoneNumber;
  canManage: boolean;
}) {
  const updateMutation = useUpdatePhoneNumberMutation();
  const methods = useForm<PhoneNumberSettingsValues>({
    resolver: zodResolver(phoneNumberSettingsSchema),
    values: { isEnabled: phone?.isEnabled, isDefault: phone?.isDefault },
  });
  const formId = `whatsapp-phone-${phone?.id}`;
  const save = async (values: PhoneNumberSettingsValues) => {
    if (!canManage) return;
    try {
      await updateMutation.mutateAsync({ id: phone?.id, data: values });
      methods.reset(values);
    } catch (error) {
      methods.reset({ isEnabled: phone?.isEnabled, isDefault: phone?.isDefault });
      methods.setError("root", { message: getErrorMessage(error) });
    }
  };
  return (
    <>
      <div>
        {phone?.isDefault ? (
          <Badge className="bg-primary/10 text-primary border-primary/20">
            <CheckIcon className="mr-1 h-3 w-3" />
            Default
          </Badge>
        ) : canManage ? (
          <Button
            type="submit"
            form={formId}
            variant="ghost"
            size="sm"
            className="h-7 text-xs"
            disabled={updateMutation?.isPending}
            onClick={() => methods.setValue("isDefault", true)}
          >
            Set Default
          </Button>
        ) : (
          "—"
        )}
      </div>
      <div>
        {canManage ? (
          <FormWrapper id={formId} methods={methods} onSubmit={save} className="space-y-1">
            <ControlledSwitch
              name="isEnabled"
              id={`${formId}-enabled`}
              aria-label={`Enabled ${phone?.displayPhoneNumber}`}
              disabled={updateMutation?.isPending}
              handleChange={() => {
                void methods.handleSubmit(save)();
              }}
            />
            {methods?.formState?.errors?.root?.message && (
              <p role="alert" className="text-destructive text-xs">
                {methods?.formState?.errors?.root?.message}
              </p>
            )}
          </FormWrapper>
        ) : (
          <Badge variant="outline">{phone?.isEnabled ? "Enabled" : "Disabled"}</Badge>
        )}
      </div>
    </>
  );
}
