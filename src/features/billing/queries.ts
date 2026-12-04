"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  cancelTenantSubscription,
  createCheckoutOrder,
  getPlatformInvoices,
  getPlatformPayments,
  getTenantInvoiceById,
  getTenantInvoices,
  getTenantPayments,
  issuePlatformRefund,
  verifyOrderPayment,
} from "./api";
import { billingKeys } from "./keys";
import type {
  CancelSubscriptionInput,
  CheckoutOrderInput,
  IssueRefundInput,
  ListInvoicesQuery,
  ListPaymentsQuery,
  VerifyOrderPaymentInput,
} from "./schemas";

/**
 * Handles tenant invoices query options.
 * @param query - Input parameter.
 */
export const tenantInvoicesQueryOptions = (query?: ListInvoicesQuery) =>
  queryOptions({
    queryKey: billingKeys.tenantInvoices(query),
    queryFn: ({ signal }) => getTenantInvoices(query, signal),
  });

/**
 * React hook for tenant invoices.
 * @param query - Input parameter.
 */
export function useTenantInvoices(query?: ListInvoicesQuery) {
  return useQuery(tenantInvoicesQueryOptions(query));
}

/**
 * Handles tenant invoice detail query options.
 * @param id - Input parameter.
 */
export const tenantInvoiceDetailQueryOptions = (id: string) =>
  queryOptions({
    queryKey: billingKeys.tenantInvoiceDetail(id),
    queryFn: ({ signal }) => getTenantInvoiceById(id, signal),
    enabled: Boolean(id),
  });

/**
 * React hook for tenant invoice detail.
 * @param id - Input parameter.
 */
export function useTenantInvoiceDetail(id: string) {
  return useQuery(tenantInvoiceDetailQueryOptions(id));
}

/**
 * Handles platform invoices query options.
 * @param query - Input parameter.
 */
export const platformInvoicesQueryOptions = (query?: ListInvoicesQuery & { tenantId?: string }) =>
  queryOptions({
    queryKey: billingKeys.platformInvoices(query),
    queryFn: ({ signal }) => getPlatformInvoices(query, signal),
  });

/**
 * React hook for platform invoices.
 * @param query - Input parameter.
 */
export function usePlatformInvoices(query?: ListInvoicesQuery & { tenantId?: string }) {
  return useQuery(platformInvoicesQueryOptions(query));
}

// ==========================================
// Razorpay Payments Hooks
// ==========================================

/**
 * Handles tenant payments query options.
 * @param query - Input parameter.
 */
export const tenantPaymentsQueryOptions = (query?: ListPaymentsQuery) =>
  queryOptions({
    queryKey: billingKeys.tenantPayments(query),
    queryFn: ({ signal }) => getTenantPayments(query, signal),
  });

/**
 * React hook for tenant payments.
 * @param query - Input parameter.
 */
export function useTenantPayments(query?: ListPaymentsQuery) {
  return useQuery(tenantPaymentsQueryOptions(query));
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
 * @param query - Input parameter.
 */
export const platformPaymentsQueryOptions = (query?: ListPaymentsQuery) =>
  queryOptions({
    queryKey: billingKeys.platformPayments(query),
    queryFn: ({ signal }) => getPlatformPayments(query, signal),
  });

/**
 * React hook for platform payments.
 * @param query - Input parameter.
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
