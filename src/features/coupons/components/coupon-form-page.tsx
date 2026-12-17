"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";

import {
  ControlledCheckbox,
  ControlledDatePicker,
  ControlledInput,
  ControlledSelect,
  FormWrapper,
} from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PLATFORM_ROUTES } from "@/config/routes";
import { PLAN_CURRENCY_OPTIONS, usePlatformPlans } from "@/features/plans";
import { getErrorMessage } from "@/lib/api/errors";
import { formatMinorCurrency } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";

import { useCoupon, useCouponHistory, useSaveCoupon } from "../queries";
import { couponFormSchema, type CouponFormInput } from "../schemas";

function toLocalDateTime(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function CouponFormPage({ couponId }: { couponId?: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const query = useCoupon(couponId);
  const history = useCouponHistory(couponId);
  const plans = usePlatformPlans({ includeInactive: false });
  const immutable = Boolean(couponId) && (!history.data || history.data.length > 0);
  const save = useSaveCoupon(couponId);
  const [error, setError] = useState<string | null>(null);
  const methods = useForm<CouponFormInput>({
    resolver: zodResolver(couponFormSchema),
    defaultValues: {
      code: "",
      name: "",
      type: "PERCENT",
      value: 10,
      currency: "INR",
      maxRedemptions: "",
      maxDiscountMinor: "",
      validFrom: "",
      validUntil: "",
      allowedPlanKeys: [],
      allowedIntervals: [],
      firstPurchaseOnly: true,
      isActive: true,
    },
  });
  useEffect(() => {
    const c = query.data;
    if (c)
      methods.reset({
        code: c.code,
        name: c.name,
        type: c.type,
        value: c.percentOff ?? c.amountOffMinor ?? 1,
        currency: c.currency ?? "INR",
        maxRedemptions: c.maxRedemptions?.toString() ?? "",
        maxDiscountMinor: c.maxDiscountMinor?.toString() ?? "",
        validFrom: toLocalDateTime(c.validFrom),
        validUntil: toLocalDateTime(c.validUntil),
        allowedPlanKeys: c.allowedPlanKeys ?? [],
        allowedIntervals: c.allowedIntervals ?? [],
        firstPurchaseOnly: c.firstPurchaseOnly,
        isActive: c.isActive,
      });
  }, [query.data, methods]);
  const submit = async (v: CouponFormInput) => {
    setError(null);
    try {
      await save.mutateAsync({
        code: v.code || undefined,
        name: v.name,
        type: v.type,
        percentOff: v.type === "PERCENT" ? v.value : null,
        amountOffMinor: v.type === "FIXED_AMOUNT" ? v.value : null,
        currency: v.type === "FIXED_AMOUNT" ? v.currency : null,
        maxRedemptions: v.maxRedemptions ? Number(v.maxRedemptions) : null,
        maxDiscountMinor: v.maxDiscountMinor ? Number(v.maxDiscountMinor) : null,
        validFrom: v.validFrom ? new Date(v.validFrom).toISOString() : null,
        validUntil: v.validUntil ? new Date(v.validUntil).toISOString() : null,
        allowedPlanKeys: v.allowedPlanKeys.length ? v.allowedPlanKeys : null,
        allowedIntervals: v.allowedIntervals.length ? v.allowedIntervals : null,
        firstPurchaseOnly: v.firstPurchaseOnly,
        isActive: v.isActive,
      });
      router.push(PLATFORM_ROUTES.COUPONS);
    } catch (failure) {
      setError(getErrorMessage(failure));
    }
  };
  if (couponId && query.isPending) return <p>{t("common.loading")}</p>;
  if (query.error) return <p role="alert">{getErrorMessage(query.error)}</p>;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button asChild variant="ghost">
        <Link href={PLATFORM_ROUTES.COUPONS}>
          <ArrowLeft className="size-4" />
          {t("common.back")}
        </Link>
      </Button>
      <h1 className="text-2xl font-bold text-balance">
        {t(couponId ? "coupons.edit" : "coupons.create")}
      </h1>
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
      <FormWrapper methods={methods} onSubmit={submit}>
        <Card>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-2">
            <ControlledInput name="code" label={t("coupons.code")} disabled={immutable} />
            <ControlledInput name="name" label={t("coupons.name")} />
            <ControlledSelect
              returnPrimitiveValue
              name="type"
              label={t("coupons.type")}
              disabled={immutable}
              options={[
                { value: "PERCENT", label: t("coupons.percent") },
                { value: "FIXED_AMOUNT", label: t("coupons.fixed") },
              ]}
            />
            <ControlledInput
              name="value"
              type="number"
              label={t("coupons.value")}
              disabled={immutable}
              handleChange={(e) => methods.setValue("value", Number(e?.target?.value))}
            />
            <ControlledSelect
              returnPrimitiveValue
              name="currency"
              label={t("coupons.currency")}
              disabled={immutable}
              isClearable={false}
              options={PLAN_CURRENCY_OPTIONS.map((opt) => ({
                value: opt.value,
                label: opt.label,
              }))}
            />
            <ControlledInput name="maxRedemptions" label={t("coupons.limit")} />
            <ControlledInput
              name="maxDiscountMinor"
              label={t("coupons.cap")}
              disabled={immutable}
            />
            <ControlledDatePicker name="validFrom" includeTime label={t("coupons.from")} />
            <ControlledDatePicker name="validUntil" includeTime label={t("coupons.until")} />
            <ControlledSelect
              isMultiSelect
              returnPrimitiveValue
              name="allowedPlanKeys"
              label={t("coupons.plans")}
              placeholder="All plans (optional)"
              options={
                plans.data?.map((plan) => ({
                  value: plan.key,
                  label: `${plan.name} (${plan.key})`,
                })) ?? []
              }
            />
            <ControlledSelect
              isMultiSelect
              returnPrimitiveValue
              name="allowedIntervals"
              label={t("coupons.intervals")}
              placeholder="All intervals (optional)"
              options={[
                { value: "MONTHLY", label: "Monthly" },
                { value: "ANNUAL", label: "Annual" },
              ]}
            />
            <ControlledCheckbox name="firstPurchaseOnly" label={t("coupons.firstOnly")} />
            <ControlledCheckbox name="isActive" label={t("coupons.active")} />
          </CardContent>
        </Card>
        <div className="flex justify-end gap-3">
          <Button asChild variant="outline">
            <Link href={PLATFORM_ROUTES.COUPONS}>{t("common.cancel")}</Link>
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {t("common.save")}
          </Button>
        </div>
      </FormWrapper>
      {couponId ? (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <h2 className="font-semibold">{t("coupons.history")}</h2>
            {history.data?.map((row) => (
              <p key={row.id} className="text-sm">
                {row.tenantName
                  ? `${row.tenantName}${row.tenantSlug ? ` (${row.tenantSlug})` : ""}`
                  : row.tenantId}{" "}
                · {row.status} ·{" "}
                {formatMinorCurrency(row.discountMinor, query.data?.currency ?? "INR")}
              </p>
            ))}
            {history.error ? <p role="alert">{getErrorMessage(history.error)}</p> : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
