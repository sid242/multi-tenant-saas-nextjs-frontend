"use client";

import { useState } from "react";
import Link from "next/link";

import { useConfirmation } from "@/components/molecules/confirmation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PLATFORM_ROUTES } from "@/config/routes";
import { PlatformPermissionGate } from "@/features/platform";
import { getErrorMessage } from "@/lib/api/errors";
import { formatMinorCurrency } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";

import { useCoupons, useDeleteCoupon } from "../queries";

export function CouponsList() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState({ search: "", page: 1 });
  const [error, setError] = useState<string | null>(null);
  const query = useCoupons(filters.search, filters.page);
  const remove = useDeleteCoupon();
  const { confirm, confirmationDialog } = useConfirmation();
  return (
    <div className="space-y-6">
      {confirmationDialog}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-balance">{t("coupons.title")}</h1>
        <PlatformPermissionGate permission="coupons:create" hideInsteadOfBanner>
          <Button asChild>
            <Link href={PLATFORM_ROUTES.COUPON_NEW}>{t("common.create")}</Link>
          </Button>
        </PlatformPermissionGate>
      </div>
      <Input
        aria-label={t("common.search")}
        placeholder={t("common.search")}
        value={filters.search}
        onChange={(event) => setFilters({ search: event?.target?.value ?? "", page: 1 })}
      />
      {error || query.error ? (
        <p role="alert" className="text-destructive">
          {error ?? getErrorMessage(query.error)}
        </p>
      ) : null}
      {query.isPending ? (
        <p>{t("common.loading")}</p>
      ) : (
        <Card>
          <CardContent className="divide-y">
            {query.data?.coupons?.map((coupon) => (
              <div
                key={coupon.id}
                className="flex flex-wrap items-center justify-between gap-4 py-4"
              >
                <div>
                  <p className="font-mono font-semibold">{coupon.code}</p>
                  <p>{coupon.name}</p>
                  <p className="text-muted-foreground text-sm">
                    {t(coupon.isActive ? "coupons.active" : "coupons.inactive")} ·{" "}
                    {coupon.type === "PERCENT"
                      ? `${coupon.percentOff}%`
                      : formatMinorCurrency(
                          coupon.amountOffMinor ?? 0,
                          coupon.currency ?? "INR",
                        )}{" "}
                    · {t("coupons.usage")}: {coupon.redeemedCount}/{coupon.maxRedemptions ?? "∞"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <PlatformPermissionGate permission="coupons:update" hideInsteadOfBanner>
                    <Button asChild variant="outline">
                      <Link href={PLATFORM_ROUTES.COUPON_EDIT(coupon.id)}>{t("common.edit")}</Link>
                    </Button>
                  </PlatformPermissionGate>
                  <PlatformPermissionGate permission="coupons:delete" hideInsteadOfBanner>
                    <Button
                      variant="destructive"
                      disabled={remove.isPending}
                      onClick={async () => {
                        if (!(await confirm(t("coupons.deleteConfirm")))) return;
                        try {
                          await remove.mutateAsync(coupon.id);
                        } catch (failure) {
                          setError(getErrorMessage(failure));
                        }
                      }}
                    >
                      {t("common.delete")}
                    </Button>
                  </PlatformPermissionGate>
                </div>
              </div>
            ))}
            {query.data?.total === 0 ? <p className="py-6">{t("coupons.empty")}</p> : null}
          </CardContent>
        </Card>
      )}
      <div className="flex justify-end gap-3">
        <Button
          variant="outline"
          disabled={filters.page <= 1}
          onClick={() => setFilters((v) => ({ ...v, page: v.page - 1 }))}
        >
          {t("common.back")}
        </Button>
        <span>{filters.page}</span>
        <Button
          variant="outline"
          disabled={filters.page * 25 >= (query.data?.total ?? 0)}
          onClick={() => setFilters((v) => ({ ...v, page: v.page + 1 }))}
        >
          {t("coupons.next")}
        </Button>
      </div>
    </div>
  );
}
