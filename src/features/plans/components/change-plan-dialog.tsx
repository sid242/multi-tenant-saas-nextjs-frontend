"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { CreditCard } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
  loadRazorpayScript,
  useCreateCheckoutOrder,
  useVerifyOrderPayment,
  type RazorpayPaymentSuccessResponse,
} from "@/features/billing";
import { hasTenantPermission, useTenantContext } from "@/features/tenants";
import { getErrorMessage } from "@/lib/api/errors";
import { formatMinorCurrency } from "@/lib/format";

import { clearSessionPlanHint } from "../plan-hint";
import { tenantSubscriptionQueryOptions, useChangeSubscription, usePublicPlans } from "../queries";
import { changeSubscriptionSchema } from "../schemas";

const checkoutSchema = changeSubscriptionSchema.extend({
  billingInterval: z.enum(["MONTHLY", "ANNUAL"]),
});
type CheckoutInput = z.infer<typeof checkoutSchema>;
type CheckoutState = {
  phase: "idle" | "checkout" | "verifying" | "unconfirmed" | "verified";
  error: string | null;
  amount?: string;
  receipt?: RazorpayPaymentSuccessResponse;
};

export function ChangePlanDialog({
  open,
  onOpenChange,
  currentPlanKey,
  initialPlanKey,
  initialBillingInterval,
  autoTriggerCheckout = false,
  onVerified,
  onDismissed,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentPlanKey?: string;
  initialPlanKey?: string;
  initialBillingInterval?: "MONTHLY" | "ANNUAL";
  autoTriggerCheckout?: boolean;
  onVerified?: () => void;
  onDismissed?: () => void;
}) {
  const [checkout, setCheckout] = useState<CheckoutState>({ phase: "idle", error: null });
  const autoTriggeredRef = useRef(false);
  const queryClient = useQueryClient();
  const { data: context } = useTenantContext();
  const canManage = hasTenantPermission(context?.permissions, "billing:manage");
  const plansQuery = usePublicPlans();
  const changeSub = useChangeSubscription();
  const createOrder = useCreateCheckoutOrder();
  const verifyPayment = useVerifyOrderPayment();
  const methods = useForm<CheckoutInput>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      planKey: initialPlanKey ?? currentPlanKey ?? "PRO",
      seatCount: 1,
      billingInterval: initialBillingInterval ?? "MONTHLY",
    },
  });
  const interval = methods.watch("billingInterval");
  const targetKey = methods.watch("planKey");
  const busy =
    checkout.phase === "checkout" || checkout.phase === "verifying" || changeSub.isPending;
  const paymentReceived = checkout.phase === "unconfirmed" || checkout.phase === "verified";

  useEffect(() => {
    if (!open) return;
    if (initialPlanKey || initialBillingInterval) {
      methods.reset({
        planKey: initialPlanKey ?? currentPlanKey ?? "PRO",
        seatCount: 1,
        billingInterval: initialBillingInterval ?? "MONTHLY",
      });
    }
  }, [open, initialPlanKey, initialBillingInterval, currentPlanKey, methods]);

  const confirmPayment = useCallback(
    async (receipt: RazorpayPaymentSuccessResponse) => {
      setCheckout((state) => ({ ...state, phase: "verifying", receipt, error: null }));
      try {
        if (!receipt.razorpay_order_id) throw new Error("Missing payment order reference");
        await verifyPayment.mutateAsync({
          ...receipt,
          razorpay_order_id: receipt.razorpay_order_id,
        });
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
    [verifyPayment, queryClient, onVerified],
  );

  const onSubmit = useCallback(
    async (values: CheckoutInput) => {
      if (!canManage || busy || paymentReceived) return;
      setCheckout({ phase: "idle", error: null });
      if (values.planKey === "FREE") {
        try {
          await changeSub.mutateAsync({ planKey: "FREE", seatCount: 1 });
          clearSessionPlanHint();
          onOpenChange(false);
        } catch (error) {
          setCheckout({ phase: "idle", error: getErrorMessage(error) });
        }
        return;
      }
      setCheckout({ phase: "checkout", error: null });
      try {
        if (!(await loadRazorpayScript()) || !window.Razorpay)
          throw new Error("Unable to load the payment gateway. Please retry.");
        const order = await createOrder.mutateAsync({
          planKey: values.planKey,
          billingInterval: values.billingInterval,
        });
        setCheckout({
          phase: "checkout",
          error: null,
          amount: formatMinorCurrency(order.amountMinor, order.currency),
        });
        const gateway = new window.Razorpay({
          key: order.keyId,
          amount: order.amountMinor,
          currency: order.currency,
          name: "Workspace",
          description: `${order.planName} (${values.billingInterval})`,
          order_id: order.orderId,
          handler: (receipt) =>
            confirmPayment({
              ...receipt,
              razorpay_order_id: receipt?.razorpay_order_id ?? order.orderId,
            }),
          modal: {
            ondismiss: () => {
              setCheckout((state) =>
                state.phase === "checkout" ? { phase: "idle", error: null } : state,
              );
              onDismissed?.();
            },
          },
        });
        gateway.open();
      } catch (error) {
        setCheckout({ phase: "idle", error: getErrorMessage(error) });
      }
    },
    [
      canManage,
      busy,
      paymentReceived,
      changeSub,
      onOpenChange,
      createOrder,
      confirmPayment,
      onDismissed,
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
      });
    }
  }, [open, autoTriggerCheckout, canManage, initialPlanKey, initialBillingInterval, onSubmit]);

  return (
    <Dialog
      open={open}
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
                  if (checkout.receipt) void confirmPayment(checkout.receipt);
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
