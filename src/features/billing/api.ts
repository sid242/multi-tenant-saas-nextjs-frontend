import { api, http } from "@/lib/api/http";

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
  Payment,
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
 * Returns the BFF proxy URL for a printable platform HTML invoice receipt.
 */
export function getPlatformInvoiceReceiptUrl(invoiceId: string): string {
  return `/api/proxy/billing/platform/invoices/${encodeURIComponent(invoiceId)}/receipt`;
}

interface PaginatedEnvelope<T> {
  items?: T[];
  data?: T[];
  total?: number;
  page?: number;
  limit?: number;
  meta?: { total?: number; page?: number; limit?: number };
}

function unwrapPaginatedList<T>(
  res: T[] | PaginatedEnvelope<T> | undefined,
  query?: { page?: number; limit?: number },
): { items: T[]; total: number; page: number; limit: number } {
  if (Array.isArray(res)) {
    return {
      items: res,
      total: res.length,
      page: query?.page ?? 1,
      limit: query?.limit ?? 20,
    };
  }
  const items = Array.isArray(res?.items) ? res.items : Array.isArray(res?.data) ? res.data : [];
  return {
    items,
    total: res?.meta?.total ?? res?.total ?? items.length,
    page: res?.meta?.page ?? res?.page ?? query?.page ?? 1,
    limit: res?.meta?.limit ?? res?.limit ?? query?.limit ?? 20,
  };
}

/**
 * Retrieves tenant invoices.
 */
export async function getTenantInvoices(
  query?: ListInvoicesQuery,
  signal?: AbortSignal,
): Promise<InvoicesListResponse> {
  const { data: res } = await http.get<Invoice[] | PaginatedEnvelope<Invoice>>(
    "/billing/invoices",
    {
      params: query,
      signal,
    },
  );
  return unwrapPaginatedList(res, query);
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
  const { data: res } = await http.get<Invoice[] | PaginatedEnvelope<Invoice>>(
    "/billing/platform/invoices",
    {
      params: query,
      signal,
    },
  );
  return unwrapPaginatedList(res, query);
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
  const { data: res } = await http.get<Payment[] | PaginatedEnvelope<Payment>>(
    "/billing/payments",
    {
      params: query,
      signal,
    },
  );
  return unwrapPaginatedList(res, query);
}

/**
 * Retrieves platform payments.
 */
export async function getPlatformPayments(
  query?: ListPaymentsQuery,
  signal?: AbortSignal,
): Promise<PaymentsListResponse> {
  const { data: res } = await http.get<Payment[] | PaginatedEnvelope<Payment>>(
    "/billing/platform/payments",
    {
      params: query,
      signal,
    },
  );
  return unwrapPaginatedList(res, query);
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
