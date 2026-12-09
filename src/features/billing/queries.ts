"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  cancelTenantSubscription,
  createCheckoutOrder,
  createSubscriptionCheckout,
  getBillingConfig,
  getPlatformInvoices,
  getPlatformPayments,
  getTenantInvoiceById,
  getTenantInvoices,
  getTenantPayments,
  issuePlatformRefund,
  verifyOrderPayment,
  verifySubscriptionPayment,
} from "./api";
import { billingKeys } from "./keys";
import type {
  CancelSubscriptionInput,
  CheckoutOrderInput,
  CheckoutSubscriptionInput,
  IssueRefundInput,
  ListInvoicesQuery,
  ListPaymentsQuery,
  VerifyOrderPaymentInput,
  VerifySubscriptionPaymentInput,
} from "./schemas";

/**
 * Handles tenant invoices query options.
 */
export const tenantInvoicesQueryOptions = (query?: ListInvoicesQuery) =>
  queryOptions({
    queryKey: billingKeys.tenantInvoices(query),
    queryFn: ({ signal }) => getTenantInvoices(query, signal),
  });

/**
 * React hook for tenant invoices.
 */
export function useTenantInvoices(query?: ListInvoicesQuery) {
  return useQuery(tenantInvoicesQueryOptions(query));
}

/**
 * Handles tenant invoice detail query options.
 */
export const tenantInvoiceDetailQueryOptions = (id: string) =>
  queryOptions({
    queryKey: billingKeys.tenantInvoiceDetail(id),
    queryFn: ({ signal }) => getTenantInvoiceById(id, signal),
    enabled: Boolean(id),
  });

/**
 * React hook for tenant invoice detail.
 */
export function useTenantInvoiceDetail(id: string) {
  return useQuery(tenantInvoiceDetailQueryOptions(id));
}

/**
 * Handles platform invoices query options.
 */
export const platformInvoicesQueryOptions = (query?: ListInvoicesQuery & { tenantId?: string }) =>
  queryOptions({
    queryKey: billingKeys.platformInvoices(query),
    queryFn: ({ signal }) => getPlatformInvoices(query, signal),
  });

/**
 * React hook for platform invoices.
 */
export function usePlatformInvoices(query?: ListInvoicesQuery & { tenantId?: string }) {
  return useQuery(platformInvoicesQueryOptions(query));
}

// ==========================================
// Razorpay Payments Hooks
// ==========================================

/**
 * Handles tenant payments query options.
 */
export const tenantPaymentsQueryOptions = (query?: ListPaymentsQuery) =>
  queryOptions({
    queryKey: billingKeys.tenantPayments(query),
    queryFn: ({ signal }) => getTenantPayments(query, signal),
  });

/**
 * React hook for tenant payments.
 */
export function useTenantPayments(query?: ListPaymentsQuery) {
  return useQuery(tenantPaymentsQueryOptions(query));
}

/**
 * Handles billing config query options.
 */
export const billingConfigQueryOptions = () =>
  queryOptions({
    queryKey: billingKeys.config(),
    queryFn: ({ signal }) => getBillingConfig(signal),
    staleTime: 5 * 60 * 1000,
  });

/**
 * React hook for billing gateway config (mode, configured, currency).
 */
export function useBillingConfig() {
  return useQuery(billingConfigQueryOptions());
}

/** React hook for create checkout order. */
export function useCreateCheckoutOrder() {
  return useMutation({
    mutationFn: (input: CheckoutOrderInput) => createCheckoutOrder(input),
  });
}

/** React hook for verify order payment. */
export function useVerifyOrderPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: VerifyOrderPaymentInput) => verifyOrderPayment(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: billingKeys.all });
      queryClient.invalidateQueries({ queryKey: ["plans"] });
      queryClient.invalidateQueries({ queryKey: ["tenants"] });
    },
  });
}

/** React hook for create subscription checkout. */
export function useCreateSubscriptionCheckout() {
  return useMutation({
    mutationFn: (input: CheckoutSubscriptionInput) => createSubscriptionCheckout(input),
  });
}

/** React hook for verify subscription payment. */
export function useVerifySubscriptionPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: VerifySubscriptionPaymentInput) => verifySubscriptionPayment(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: billingKeys.all });
      queryClient.invalidateQueries({ queryKey: ["plans"] });
      queryClient.invalidateQueries({ queryKey: ["tenants"] });
    },
  });
}

/** React hook for cancel tenant subscription. */
export function useCancelTenantSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CancelSubscriptionInput) => cancelTenantSubscription(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: billingKeys.all });
      queryClient.invalidateQueries({ queryKey: ["plans"] });
      queryClient.invalidateQueries({ queryKey: ["tenants"] });
    },
  });
}

/**
 * Handles platform payments query options.
 */
export const platformPaymentsQueryOptions = (query?: ListPaymentsQuery) =>
  queryOptions({
    queryKey: billingKeys.platformPayments(query),
    queryFn: ({ signal }) => getPlatformPayments(query, signal),
  });

/**
 * React hook for platform payments.
 */
export function usePlatformPayments(query?: ListPaymentsQuery) {
  return useQuery(platformPaymentsQueryOptions(query));
}

/** React hook for issue platform refund. */
export function useIssuePlatformRefund() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ paymentId, input }: { paymentId: string; input: IssueRefundInput }) =>
      issuePlatformRefund(paymentId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: billingKeys.all });
    },
  });
}
