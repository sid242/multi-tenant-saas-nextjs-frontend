"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, FlaskConical } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  billingKeys,
  loadRazorpayScript,
  useBillingConfig,
  useCancelTenantSubscription,
  useCreateCheckoutOrder,
  useCreateSubscriptionCheckout,
  useVerifyOrderPayment,
  useVerifySubscriptionPayment,
  type RazorpayPaymentSuccessResponse,
} from "@/features/billing";
import { CouponCheckoutField } from "@/features/coupons";
import { useSocketEvent } from "@/features/realtime";
import { hasTenantPermission, useTenantContext } from "@/features/tenants";
import { getErrorMessage } from "@/lib/api/errors";
import { api } from "@/lib/api/http";
import type { User } from "@/lib/api/types";
import { formatMinorCurrency } from "@/lib/format";

import { clearSessionPlanHint } from "../plan-hint";
import { tenantSubscriptionQueryOptions, useChangeSubscription, usePublicPlans } from "../queries";
import { changeSubscriptionSchema } from "../schemas";

const checkoutSchema = changeSubscriptionSchema.extend({
  billingInterval: z.enum(["MONTHLY", "ANNUAL"]),
  couponCode: z.string().optional(),
});
type CheckoutInput = z.infer<typeof checkoutSchema>;
type CheckoutState = {
  phase: "idle" | "checkout" | "verifying" | "unconfirmed" | "verified";
  error: string | null;
  amount?: string;
  keyId?: string;
  receipt?: RazorpayPaymentSuccessResponse;
  mode?: "order" | "subscription";
};

export function ChangePlanDialog({
  open,
  onOpenChange,
  currentPlanKey,
  initialPlanKey,
  initialBillingInterval,
  initialCouponCode,
  autoTriggerCheckout = false,
  onVerified,
  onDismissed,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentPlanKey?: string;
  initialPlanKey?: string;
  initialBillingInterval?: "MONTHLY" | "ANNUAL";
  initialCouponCode?: string;
  autoTriggerCheckout?: boolean;
  onVerified?: () => void;
  onDismissed?: () => void;
}) {
  const [checkout, setCheckout] = useState<CheckoutState>({ phase: "idle", error: null });
  const [gatewayOpen, setGatewayOpen] = useState(false);
  const autoTriggeredRef = useRef(false);
  const queryClient = useQueryClient();
  const { data: context } = useTenantContext();
  const canManage = hasTenantPermission(context?.permissions, "billing:manage");
  const plansQuery = usePublicPlans();
  const billingConfigQuery = useBillingConfig();
  const meQuery = useQuery({
    queryKey: ["users", "me"],
    queryFn: ({ signal }) => api.get<User>("/users/me", { signal }),
    staleTime: 5 * 60 * 1000,
    enabled: open,
  });
  const changeSub = useChangeSubscription();
  const cancelSub = useCancelTenantSubscription();
  const createOrder = useCreateCheckoutOrder();
  const verifyPayment = useVerifyOrderPayment();
  const createSubscription = useCreateSubscriptionCheckout();
  const verifySubscription = useVerifySubscriptionPayment();
  const methods = useForm<CheckoutInput>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      planKey: initialPlanKey ?? currentPlanKey ?? "PRO",
      seatCount: 1,
      billingInterval: initialBillingInterval ?? "MONTHLY",
    },
  });
  const interval = methods.watch("billingInterval");
  useEffect(() => {
    methods.setValue("couponCode", initialCouponCode ?? "");
  }, [initialCouponCode, methods]);
  const previousSelection = useRef<string | null>(null);
  const selection = `${methods.watch("planKey")}:${interval}`;
  useEffect(() => {
    if (previousSelection.current && previousSelection.current !== selection)
      methods.setValue("couponCode", "");
    previousSelection.current = selection;
  }, [selection, methods]);
  const targetKey = methods.watch("planKey");
  const busy =
    checkout.phase === "checkout" ||
    checkout.phase === "verifying" ||
    changeSub.isPending ||
    cancelSub.isPending;
  const paymentReceived = checkout.phase === "unconfirmed" || checkout.phase === "verified";
  const isTestMode =
    billingConfigQuery.data?.mode === "test" || Boolean(checkout.keyId?.startsWith("rzp_test_"));

  const handleRealtimeBillingUpdate = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: billingKeys.all });
    void queryClient.invalidateQueries({ queryKey: tenantSubscriptionQueryOptions().queryKey });
    void queryClient.invalidateQueries({ queryKey: ["tenants"] });
    setCheckout((state) =>
      state.phase === "checkout" || state.phase === "verifying" || state.phase === "unconfirmed"
        ? { ...state, phase: "verified", error: null, receipt: undefined }
        : state,
    );
  }, [queryClient]);

  useSocketEvent("billing:payment_success", handleRealtimeBillingUpdate);
  useSocketEvent("billing:subscription_activated", handleRealtimeBillingUpdate);

  useEffect(() => {
    if (!open) return;
    if (initialPlanKey || initialBillingInterval) {
      methods.reset({
        planKey: initialPlanKey ?? currentPlanKey ?? "PRO",
        seatCount: 1,
        billingInterval: initialBillingInterval ?? "MONTHLY",
        couponCode: initialCouponCode,
      });
    }
  }, [open, initialPlanKey, initialBillingInterval, initialCouponCode, currentPlanKey, methods]);

  const confirmPayment = useCallback(
    async (receipt: RazorpayPaymentSuccessResponse, mode: "order" | "subscription" = "order") => {
      setCheckout((state) => ({ ...state, phase: "verifying", receipt, mode, error: null }));
      try {
        if (mode === "subscription") {
          if (!receipt.razorpay_subscription_id) {
            throw new Error("Missing subscription reference");
          }
          await verifySubscription.mutateAsync({
            razorpay_subscription_id: receipt.razorpay_subscription_id,
            razorpay_payment_id: receipt.razorpay_payment_id,
            razorpay_signature: receipt.razorpay_signature,
          });
        } else {
          if (!receipt.razorpay_order_id) throw new Error("Missing payment order reference");
          await verifyPayment.mutateAsync({
            ...receipt,
            razorpay_order_id: receipt.razorpay_order_id,
          });
        }
        await queryClient.invalidateQueries({
          queryKey: tenantSubscriptionQueryOptions().queryKey,
        });
        clearSessionPlanHint();
        setCheckout((state) => ({ ...state, phase: "verified", receipt: undefined }));
        onVerified?.();
      } catch {
        setCheckout((state) => ({
          ...state,
          phase: "unconfirmed",
          error:
            "The gateway accepted your payment, but subscription confirmation is still pending. Check confirmation again before starting another payment.",
        }));
      }
    },
    [verifyPayment, verifySubscription, queryClient, onVerified],
  );

  const onSubmit = useCallback(
    async (values: CheckoutInput) => {
      if (!canManage || busy || paymentReceived) return;
      setCheckout({ phase: "idle", error: null });
      if (values.planKey === "FREE") {
        try {
          try {
            await cancelSub.mutateAsync({
              immediately: true,
              reason: "Switched to Free plan",
            });
          } catch {
            await changeSub.mutateAsync({ planKey: "FREE", seatCount: 1 });
          }
          await queryClient.invalidateQueries({
            queryKey: tenantSubscriptionQueryOptions().queryKey,
          });
          clearSessionPlanHint();
          onOpenChange(false);
        } catch (error) {
          setCheckout({ phase: "idle", error: getErrorMessage(error) });
        }
        return;
      }
      setCheckout({ phase: "checkout", error: null });
      try {
        if (!values.couponCode && (!(await loadRazorpayScript()) || !window.Razorpay))
          throw new Error("Unable to load the payment gateway. Please retry.");

        const selectedPlan = plansQuery.data?.find((p) => p.key === values.planKey);
        const isOneTime =
          Boolean(values.couponCode?.trim()) || selectedPlan?.billingInterval === "LIFETIME";
        const meFullName = meQuery.data
          ? `${meQuery.data.firstName} ${meQuery.data.lastName}`.trim()
          : "";
        const prefill = {
          name: meFullName || context?.tenant?.name || undefined,
          email: meQuery.data?.email ?? undefined,
        };

        if (isOneTime) {
          const order = await createOrder.mutateAsync({
            planKey: values.planKey,
            billingInterval: values.billingInterval,
            couponCode: values.couponCode?.trim().toUpperCase() || undefined,
          });
          if (order.amountMinor === 0) {
            await queryClient.invalidateQueries({
              queryKey: tenantSubscriptionQueryOptions().queryKey,
            });
            await queryClient.invalidateQueries({ queryKey: billingKeys.all });
            clearSessionPlanHint();
            setCheckout({ phase: "verified", error: null });
            onVerified?.();
            return;
          }
          setCheckout({
            phase: "checkout",
            error: null,
            keyId: order.keyId,
            amount: formatMinorCurrency(order.amountMinor, order.currency),
            mode: "order",
          });
          if (!(await loadRazorpayScript()) || !window.Razorpay)
            throw new Error("Unable to load the payment gateway");
          const gateway = new window.Razorpay({
            key: order.keyId,
            amount: order.amountMinor,
            currency: order.currency,
            name: context?.tenant?.name || "Workspace",
            description: `${order.planName} (${values.billingInterval})`,
            order_id: order.orderId,
            prefill,
            handler: (receipt) => {
              setGatewayOpen(false);
              return confirmPayment(
                {
                  ...receipt,
                  razorpay_order_id: receipt?.razorpay_order_id ?? order.orderId,
                },
                "order",
              );
            },
            modal: {
              ondismiss: () => {
                setGatewayOpen(false);
                setCheckout((state) =>
                  state.phase === "checkout" ? { phase: "idle", error: null } : state,
                );
                onDismissed?.();
              },
            },
          });
          gateway.on?.("payment.failed", (resp) => {
            setCheckout({
              phase: "idle",
              error:
                resp?.error?.description ||
                resp?.error?.reason ||
                "Payment failed at Razorpay. Please try again.",
            });
          });
          setGatewayOpen(true);
          gateway.open();
        } else {
          const sub = await createSubscription.mutateAsync({
            planKey: values.planKey,
            billingInterval: values.billingInterval,
            totalCount: values.billingInterval === "ANNUAL" ? 10 : 120,
          });
          setCheckout({
            phase: "checkout",
            error: null,
            keyId: sub.keyId,
            amount: formatMinorCurrency(sub.amountMinor, sub.currency),
            mode: "subscription",
          });
          if (!window.Razorpay) throw new Error("Unable to load the payment gateway");
          const gateway = new window.Razorpay({
            key: sub.keyId,
            name: context?.tenant?.name || "Workspace",
            description: `${sub.planName} (${values.billingInterval})`,
            subscription_id: sub.subscriptionId,
            prefill,
            handler: (receipt) => {
              setGatewayOpen(false);
              return confirmPayment(
                {
                  ...receipt,
                  razorpay_subscription_id: receipt?.razorpay_subscription_id ?? sub.subscriptionId,
                },
                "subscription",
              );
            },
            modal: {
              ondismiss: () => {
                setGatewayOpen(false);
                setCheckout((state) =>
                  state.phase === "checkout" ? { phase: "idle", error: null } : state,
                );
                onDismissed?.();
              },
            },
          });
          gateway.on?.("payment.failed", (resp) => {
            setCheckout({
              phase: "idle",
              error:
                resp?.error?.description ||
                resp?.error?.reason ||
                "Subscription payment failed at Razorpay. Please try again.",
            });
          });
          setGatewayOpen(true);
          gateway.open();
        }
      } catch (error) {
        setGatewayOpen(false);
        setCheckout({ phase: "idle", error: getErrorMessage(error) });
      }
    },
    [
      canManage,
      busy,
      paymentReceived,
      cancelSub,
      changeSub,
      queryClient,
      onOpenChange,
      plansQuery.data,
      meQuery.data,
      context?.tenant?.name,
      createOrder,
      createSubscription,
      confirmPayment,
      onDismissed,
      onVerified,
    ],
  );

  useEffect(() => {
    if (
      open &&
      autoTriggerCheckout &&
      !autoTriggeredRef.current &&
      canManage &&
      initialPlanKey &&
      initialPlanKey !== "FREE" &&
      initialPlanKey !== "ENTERPRISE"
    ) {
      autoTriggeredRef.current = true;
      void onSubmit({
        planKey: initialPlanKey,
        seatCount: 1,
        billingInterval: initialBillingInterval ?? "MONTHLY",
        couponCode: initialCouponCode,
      });
    }
  }, [
    open,
    autoTriggerCheckout,
    canManage,
    initialPlanKey,
    initialBillingInterval,
    initialCouponCode,
    onSubmit,
  ]);

  return (
    // Temporarily close the Radix Dialog while Razorpay's external iframe modal is open,
    // otherwise Radix's focus trap and body pointer-events lock block all input inside Razorpay.
    <Dialog
      open={open && !gatewayOpen}
      onOpenChange={(value) => {
        if (!busy) {
          onOpenChange(value);
          if (!value && checkout.phase === "verified") setCheckout({ phase: "idle", error: null });
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="size-5" />
            Change workspace plan
            {isTestMode && (
              <Badge variant="outline" className="border-warning/40 bg-warning/10 text-warning">
                <FlaskConical className="mr-1 size-3" />
                Razorpay Test Mode
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            Choose a tier and billing interval. The secure checkout shows the final order amount.
          </DialogDescription>
        </DialogHeader>
        <FormWrapper methods={methods} onSubmit={onSubmit} className="space-y-4">
          {!canManage && (
            <Alert variant="destructive">
              <AlertDescription>Billing management permission is required.</AlertDescription>
            </Alert>
          )}
          {plansQuery.isError && (
            <Alert variant="destructive">
              <AlertDescription>
                Plans could not be loaded.{" "}
                <Button type="button" variant="link" onClick={() => void plansQuery.refetch()}>
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {checkout.error && (
            <Alert role="alert">
              <AlertDescription>{checkout.error}</AlertDescription>
            </Alert>
          )}
          {checkout.phase === "verifying" && (
            <p role="status" className="text-sm">
              Confirming your payment…
            </p>
          )}
          {checkout.phase === "verified" && (
            <Alert>
              <AlertDescription role="status">
                Payment verified. Your workspace subscription has been updated.
              </AlertDescription>
            </Alert>
          )}
          {checkout.amount && (
            <p className="text-sm tabular-nums">Order total: {checkout.amount}</p>
          )}
          <ControlledSelect
            name="billingInterval"
            label="Billing interval"
            options={[
              { value: "MONTHLY", label: "Monthly" },
              { value: "ANNUAL", label: "Annual" },
            ]}
            returnPrimitiveValue
            disabled={busy || paymentReceived || !canManage}
          />
          <ControlledSelect
            name="planKey"
            label="Target plan"
            options={
              plansQuery.data?.map((plan) => ({
                value: plan.key,
                label: `${plan.name}${plan.key === currentPlanKey ? " (Current plan)" : ""} — ${formatMinorCurrency(interval === "ANNUAL" ? (plan.priceYearlyMinor ?? plan.priceCents * 12) : (plan.priceMonthlyMinor ?? plan.priceCents), plan.currency)}/${interval === "ANNUAL" ? "year" : "month"}`,
              })) ?? []
            }
            returnPrimitiveValue
            disabled={plansQuery.isLoading || busy || paymentReceived || !canManage}
            required
          />
          <CouponCheckoutField
            currency={plansQuery.data?.find((plan) => plan.key === targetKey)?.currency ?? "INR"}
            key={selection}
            planKey={methods.getValues("planKey")}
            billingInterval={interval}
            disabled={busy || paymentReceived || !canManage}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => {
                onOpenChange(false);
                if (checkout.phase === "verified") setCheckout({ phase: "idle", error: null });
              }}
            >
              {checkout.phase === "verified" ? "Done" : "Close"}
            </Button>
            {checkout.phase === "unconfirmed" && checkout.receipt ? (
              <Button
                type="button"
                onClick={() => {
                  if (checkout.receipt) void confirmPayment(checkout.receipt, checkout.mode);
                }}
              >
                Check confirmation
              </Button>
            ) : (
              checkout.phase !== "verified" && (
                <SubmitButton
                  pending={busy}
                  disabled={
                    !canManage || plansQuery.isLoading || plansQuery.isError || paymentReceived
                  }
                >
                  {targetKey === "FREE" ? "Switch to Free" : "Proceed to checkout"}
                </SubmitButton>
              )
            )}
          </DialogFooter>
        </FormWrapper>
      </DialogContent>
    </Dialog>
  );
}
