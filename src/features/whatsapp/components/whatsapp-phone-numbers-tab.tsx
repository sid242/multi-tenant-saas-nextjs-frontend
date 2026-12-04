"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { CheckIcon, PhoneIcon, ShieldCheckIcon } from "lucide-react";
import { useForm } from "react-hook-form";

import { ControlledSwitch, FormWrapper } from "@/components/molecules/forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { getErrorMessage } from "@/lib/api/errors";
import { useCan, usePermission } from "@/lib/auth/capabilities";

import { useUpdatePhoneNumberMutation, whatsAppPhoneNumbersQueryOptions } from "../queries";
import { phoneNumberSettingsSchema, type PhoneNumberSettingsValues } from "../schemas";
import type { WhatsAppPhoneNumber } from "../types";

/** Renders the whats app phone numbers tab component. */
export function WhatsAppPhoneNumbersTab() {
  const readPermission = usePermission(TENANT_PERMISSIONS.WHATSAPP_PHONE_NUMBER_READ);
  const writePermission = usePermission(TENANT_PERMISSIONS.WHATSAPP_PHONE_NUMBER_MANAGE);
  const readPolicy = useCan("whatsapp-accounts", "read");
  const writePolicy = useCan("whatsapp-accounts", "update");
  const canRead = readPermission && readPolicy;
  const canManage = writePermission && writePolicy;
  const { data: numbers = [], isLoading } = useQuery({
    ...whatsAppPhoneNumbersQueryOptions(),
    enabled: canRead,
  });

  if (!canRead)
    return <p role="status">Access Restricted: you cannot view WhatsApp phone numbers.</p>;

  if (isLoading) {
    return (
      <Card>
        <CardContent className="text-muted-foreground p-6 text-sm">
          Loading phone numbers...
        </CardContent>
      </Card>
    );
  }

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
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Phone Number</TableHead>
                <TableHead>Verified Display Name</TableHead>
                <TableHead>Phone Number ID</TableHead>
                <TableHead>Quality Rating</TableHead>
                <TableHead>Messaging Limit</TableHead>
                <TableHead>Default</TableHead>
                <TableHead>Enabled</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {numbers.map((phone) => (
                <TableRow key={phone.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <PhoneIcon className="text-muted-foreground h-4 w-4" />
                      <span>{phone.displayPhoneNumber}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <span>{phone.verifiedName || "N/A"}</span>
                      {phone.verifiedName && (
                        <ShieldCheckIcon className="h-3.5 w-3.5 text-emerald-500" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground font-mono text-xs">
                    {phone.phoneNumberId}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        phone.qualityRating === "GREEN"
                          ? "border-emerald-500 text-emerald-600"
                          : phone.qualityRating === "YELLOW"
                            ? "border-amber-500 text-amber-600"
                            : "border-muted text-muted-foreground"
                      }
                    >
                      {phone.qualityRating || "UNKNOWN"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {phone.messagingLimit || "TIER_1K"}
                  </TableCell>
                  <PhoneManagementCells
                    phone={phone}
                    canManage={canManage && phone?.canManage === true}
                  />
                </TableRow>
              ))}
            </TableBody>
          </Table>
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
      <TableCell>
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
      </TableCell>
      <TableCell>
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
      </TableCell>
    </>
  );
}
