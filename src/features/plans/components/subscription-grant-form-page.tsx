"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import {
  ControlledInput,
  ControlledSelect,
  ControlledTextarea,
  FormWrapper,
} from "@/components/molecules/forms";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PLATFORM_ROUTES } from "@/config/routes";
import { usePlatformTenantOptions } from "@/features/platform";
import { getErrorMessage } from "@/lib/api/errors";
import { api } from "@/lib/api/http";
import { useDebouncedValue } from "@/lib/hooks";
import { useTranslation } from "@/lib/i18n";

import { useAssignSubscription, usePlatformPlans } from "../queries";
import { assignSubscriptionSchema, type AssignSubscriptionInput } from "../schemas";

/** Staff grants have their own page because they require more than four inputs. */
export function SubscriptionGrantFormPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [tenantSearch, setTenantSearch] = useState("");
  const debouncedTenantSearch = useDebouncedValue(tenantSearch, 250);
  const plans = usePlatformPlans({ includeInactive: false });
  const tenantsQuery = usePlatformTenantOptions({
    limit: 50,
    search: debouncedTenantSearch || undefined,
  });
  const tenantOptions = useMemo(
    () =>
      (tenantsQuery.data?.items ?? []).map((tenant) => ({
        value: tenant.id,
        label: `${tenant.name} (${tenant.slug})`,
        description: `${tenant.plan} · ${tenant.status}`,
      })),
    [tenantsQuery.data?.items],
  );
  const mutation = useAssignSubscription();
  const methods = useForm<AssignSubscriptionInput>({
    resolver: zodResolver(assignSubscriptionSchema),
    defaultValues: {
      tenantId: "",
      planKey: "PRO",
      grantType: "TRIAL",
      endsAt: "",
      reason: "",
      seatCount: 1,
      billingInterval: "MONTHLY",
    },
  });
  const values = useWatch({ control: methods.control });
  const current = useQuery({
    queryKey: ["platform-grant-subscription", values?.tenantId],
    enabled: /^[a-f0-9-]{36}$/i.test(values?.tenantId ?? ""),
    queryFn: ({ signal }) =>
      api.get<{
        subscription: {
          provider?: string;
          providerSubscriptionId?: string | null;
          status?: string;
        } | null;
      }>(`/plans/platform/tenants/${values?.tenantId}/subscription`, { signal }),
  });
  const subscription = current.data?.subscription;
  const isPaid =
    subscription?.provider === "razorpay" &&
    Boolean(subscription?.providerSubscriptionId) &&
    ["ACTIVE", "TRIALING", "PAST_DUE"].includes(subscription?.status ?? "");
  const submit = async (input: AssignSubscriptionInput) => {
    setError(null);
    try {
      await mutation.mutateAsync({
        ...input,
        endsAt: input.endsAt ? new Date(input.endsAt).toISOString() : undefined,
        reason: input.reason || undefined,
      });
      router.push(PLATFORM_ROUTES.SUBSCRIPTIONS);
    } catch (failure) {
      setError(getErrorMessage(failure));
    }
  };
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button asChild variant="ghost">
        <Link href={PLATFORM_ROUTES.SUBSCRIPTIONS}>
          <ArrowLeft className="size-4" />
          {t("common.back")}
        </Link>
      </Button>
      <h1 className="text-2xl font-bold text-balance">{t("billingGrants.title")}</h1>
      <p className="text-muted-foreground">{t("billingGrants.description")}</p>
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <FormWrapper methods={methods} onSubmit={submit}>
        <Card>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-2">
            <ControlledSelect
              returnPrimitiveValue
              name="tenantId"
              label={t("billingGrants.workspace")}
              placeholder="Select a workspace…"
              searchPlaceholder="Search workspace by name or slug…"
              options={tenantOptions}
              loading={tenantsQuery.isLoading}
              onSearchChange={setTenantSearch}
              isClearable={false}
            />
            <ControlledSelect
              returnPrimitiveValue
              name="planKey"
              label={t("billingGrants.plan")}
              options={plans.data?.map((plan) => ({ value: plan.key, label: plan.name })) ?? []}
            />
            <ControlledSelect
              returnPrimitiveValue
              name="grantType"
              label={t("billingGrants.type")}
              options={["TRIAL", "COMPLIMENTARY", "PERMANENT"].map((value) => ({
                value,
                label: t(`billingGrants.${value}`),
              }))}
            />
            <ControlledSelect
              returnPrimitiveValue
              name="billingInterval"
              label={t("billingGrants.interval")}
              options={["MONTHLY", "ANNUAL", "LIFETIME"].map((value) => ({
                value,
                label: t(`billingGrants.${value}`),
              }))}
            />
            {values?.grantType !== "PERMANENT" ? (
              <ControlledInput
                name="endsAt"
                type="datetime-local"
                label={t("billingGrants.endsAt")}
              />
            ) : null}
            <ControlledInput
              name="seatCount"
              type="number"
              min={1}
              handleChange={(e) => methods.setValue("seatCount", Number(e?.target?.value))}
              label={t("billingGrants.seats")}
            />
            <ControlledTextarea name="reason" label={t("billingGrants.reason")} />
          </CardContent>
        </Card>
        {isPaid ? (
          <Alert>
            <AlertDescription>{t("billingGrants.paidWarning")}</AlertDescription>
          </Alert>
        ) : null}
        {isPaid ? (
          <ControlledSelect
            returnPrimitiveValue
            name="cancelProviderSubscription"
            label={t("billingGrants.cancellation")}
            options={[
              { value: "AT_PERIOD_END", label: t("billingGrants.atPeriodEnd") },
              { value: "IMMEDIATELY", label: t("billingGrants.immediately") },
            ]}
          />
        ) : null}
        <div className="flex justify-end gap-3">
          <Button asChild variant="outline">
            <Link href={PLATFORM_ROUTES.SUBSCRIPTIONS}>{t("common.cancel")}</Link>
          </Button>
          <Button
            type="submit"
            disabled={
              mutation.isPending ||
              current.isFetching ||
              (isPaid && !values?.cancelProviderSubscription)
            }
          >
            {t("billingGrants.submit")}
          </Button>
        </div>
      </FormWrapper>
    </div>
  );
}
