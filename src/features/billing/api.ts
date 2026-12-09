import { api } from "@/lib/api/http";

import type {
  BillingConfig,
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
 * Retrieves safe public billing gateway configuration.
 */
export async function getBillingConfig(signal?: AbortSignal): Promise<BillingConfig> {
  return api.get<BillingConfig>("/billing/config", { signal });
}

/**
 * Returns the BFF proxy URL for a printable HTML invoice receipt.
 */
export function getTenantInvoiceReceiptUrl(invoiceId: string): string {
  return `/api/proxy/billing/invoices/${encodeURIComponent(invoiceId)}/receipt`;
}

/**
 * Retrieves tenant invoices.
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
 */
export async function getTenantInvoiceById(id: string, signal?: AbortSignal): Promise<Invoice> {
  return api.get<Invoice>(`/billing/invoices/${id}`, { signal });
}

/**
 * Retrieves platform invoices.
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
 */
export async function createCheckoutOrder(
  input: CheckoutOrderInput,
): Promise<CheckoutOrderResponse> {
  return api.post<CheckoutOrderResponse>("/billing/checkout/order", input);
}

/**
 * Verifies order payment.
 */
export async function verifyOrderPayment(
  input: VerifyOrderPaymentInput,
): Promise<{ success: boolean; status: string; planKey?: string; planName?: string }> {
  return api.post("/billing/checkout/verify", input);
}

/**
 * Creates subscription checkout.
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
 */
export async function verifySubscriptionPayment(
  input: VerifySubscriptionPaymentInput,
): Promise<{ success: boolean; status: string }> {
  return api.post("/billing/subscriptions/verify", input);
}

/**
 * Cancels tenant subscription.
 */
export async function cancelTenantSubscription(
  input: CancelSubscriptionInput,
): Promise<{ success: boolean; immediately: boolean; cancelAtPeriodEnd: boolean }> {
  return api.post("/billing/subscriptions/cancel", input);
}

/**
 * Retrieves tenant payments.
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
 */
export async function issuePlatformRefund(
  paymentId: string,
  input: IssueRefundInput,
): Promise<unknown> {
  return api.post(`/billing/platform/payments/${paymentId}/refund`, input);
}
