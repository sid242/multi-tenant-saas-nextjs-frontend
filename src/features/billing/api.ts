import { api } from "@/lib/api/http";

import type {
  CancelSubscriptionInput,
  CheckoutOrderInput,
  CheckoutOrderResponse,
  CheckoutSubscriptionInput,
  Invoice,
  InvoicesListResponse,
  IssueRefundInput,
  ListInvoicesQuery,
  ListPaymentsQuery,
  PaymentsListResponse,
  VerifyOrderPaymentInput,
  VerifySubscriptionPaymentInput,
} from "./schemas";

/**
 * Retrieves tenant invoices.
 * @param query - Input parameter.
 * @param signal - Input parameter.
 */
export async function getTenantInvoices(
  query?: ListInvoicesQuery,
  signal?: AbortSignal,
): Promise<InvoicesListResponse> {
  return api.get<InvoicesListResponse>("/billing/invoices", {
    params: query,
    signal,
  });
}

/**
 * Retrieves tenant invoice by id.
 * @param id - Input parameter.
 * @param signal - Input parameter.
 */
export async function getTenantInvoiceById(id: string, signal?: AbortSignal): Promise<Invoice> {
  return api.get<Invoice>(`/billing/invoices/${id}`, { signal });
}

/**
 * Retrieves platform invoices.
 * @param query - Input parameter.
 * @param signal - Input parameter.
 */
export async function getPlatformInvoices(
  query?: ListInvoicesQuery & { tenantId?: string },
  signal?: AbortSignal,
): Promise<InvoicesListResponse> {
  return api.get<InvoicesListResponse>("/billing/platform/invoices", {
    params: query,
    signal,
  });
}

// ==========================================
// Razorpay Checkout, Subscriptions & Payments
// ==========================================

/**
 * Creates checkout order.
 * @param input - Input parameter.
 */
export async function createCheckoutOrder(
  input: CheckoutOrderInput,
): Promise<CheckoutOrderResponse> {
  return api.post<CheckoutOrderResponse>("/billing/checkout/order", input);
}

/**
 * Verifies order payment.
 * @param input - Input parameter.
 */
export async function verifyOrderPayment(
  input: VerifyOrderPaymentInput,
): Promise<{ success: boolean; status: string; planKey?: string; planName?: string }> {
  return api.post("/billing/checkout/verify", input);
}

/**
 * Creates subscription checkout.
 * @param input - Input parameter.
 */
export async function createSubscriptionCheckout(input: CheckoutSubscriptionInput): Promise<{
  keyId: string;
  subscriptionId: string;
  planName: string;
  amountMinor: number;
  currency: string;
}> {
  return api.post("/billing/subscriptions", input);
}

/**
 * Verifies subscription payment.
 * @param input - Input parameter.
 */
export async function verifySubscriptionPayment(
  input: VerifySubscriptionPaymentInput,
): Promise<{ success: boolean; status: string }> {
  return api.post("/billing/subscriptions/verify", input);
}

/**
 * Cancels tenant subscription.
 * @param input - Input parameter.
 */
export async function cancelTenantSubscription(
  input: CancelSubscriptionInput,
): Promise<{ success: boolean; immediately: boolean; cancelAtPeriodEnd: boolean }> {
  return api.post("/billing/subscriptions/cancel", input);
}

/**
 * Retrieves tenant payments.
 * @param query - Input parameter.
 * @param signal - Input parameter.
 */
export async function getTenantPayments(
  query?: ListPaymentsQuery,
  signal?: AbortSignal,
): Promise<PaymentsListResponse> {
  return api.get<PaymentsListResponse>("/billing/payments", {
    params: query,
    signal,
  });
}

/**
 * Retrieves platform payments.
 * @param query - Input parameter.
 * @param signal - Input parameter.
 */
export async function getPlatformPayments(
  query?: ListPaymentsQuery,
  signal?: AbortSignal,
): Promise<PaymentsListResponse> {
  return api.get<PaymentsListResponse>("/billing/platform/payments", {
    params: query,
    signal,
  });
}

/**
 * Issues platform refund.
 * @param paymentId - Input parameter.
 * @param input - Input parameter.
 */
export async function issuePlatformRefund(
  paymentId: string,
  input: IssueRefundInput,
): Promise<unknown> {
  return api.post(`/billing/platform/payments/${paymentId}/refund`, input);
}
