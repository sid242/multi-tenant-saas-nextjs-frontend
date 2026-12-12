"use client";

import { useFormContext, useWatch } from "react-hook-form";

import { ControlledInput } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/errors";
import { formatMinorCurrency } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";

import { useCouponPreview } from "../queries";

export function CouponCheckoutField({
  planKey,
  billingInterval,
  disabled,
  currency = "INR",
}: {
  planKey: string;
  billingInterval: "MONTHLY" | "ANNUAL";
  disabled?: boolean;
  currency?: string;
}) {
  const { t } = useTranslation();
  const methods = useFormContext<{ couponCode?: string }>();
  const code = useWatch({ control: methods.control, name: "couponCode" }) ?? "";
  const preview = useCouponPreview();
  return (
    <div className="space-y-2">
      <ControlledInput
        name="couponCode"
        label={t("coupons.haveCode")}
        disabled={disabled}
        handleChange={() => preview.reset()}
      />
      <Button
        type="button"
        variant="outline"
        disabled={disabled || !code || preview.isPending}
        onClick={() =>
          preview.mutate({ code: code.trim().toUpperCase(), planKey, billingInterval })
        }
      >
        {t("coupons.apply")}
      </Button>
      {preview.error ? (
        <p role="alert" className="text-destructive">
          {getErrorMessage(preview.error)}
        </p>
      ) : null}
      {preview.data ? (
        <p role="status" className="text-sm">
          {preview.data.valid
            ? `${t("coupons.original")}: ${formatMinorCurrency(preview.data.originalAmountMinor ?? 0, currency)} − ${t("coupons.discount")}: ${formatMinorCurrency(preview.data.discountMinor ?? 0, currency)} = ${t("coupons.total")}: ${formatMinorCurrency(preview.data.finalAmountMinor ?? 0, currency)}`
            : t("coupons.invalid")}
        </p>
      ) : null}
    </div>
  );
}
