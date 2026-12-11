import { toEnum } from "@/lib/to-enum";

export const INVOICE_STATUSES = ["DRAFT", "OPEN", "PAID", "VOID", "UNCOLLECTABLE"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];
export const INVOICE_STATUS = toEnum(INVOICE_STATUSES);

export const PAYMENT_STATUSES = [
  "CREATED",
  "PENDING",
  "AUTHORIZED",
  "CAPTURED",
  "PAID",
  "FAILED",
  "REFUNDED",
  "PARTIALLY_REFUNDED",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const PAYMENT_STATUS = toEnum(PAYMENT_STATUSES);

export const SUBSCRIPTION_STATUSES = [
  "ACTIVE",
  "TRIALING",
  "PAST_DUE",
  "CANCELED",
  "EXPIRED",
  "PAUSED",
  "INCOMPLETE",
] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];
export const SUBSCRIPTION_STATUS = toEnum(SUBSCRIPTION_STATUSES);

export type StatusTone = "success" | "info" | "warning" | "destructive" | "neutral";

export const PAYMENT_STATUS_META: Record<PaymentStatus, { label: string; tone: StatusTone }> = {
  PAID: { label: "Paid", tone: "success" },
  CAPTURED: { label: "Captured", tone: "success" },
  AUTHORIZED: { label: "Authorized", tone: "info" },
  CREATED: { label: "Pending", tone: "warning" },
  PENDING: { label: "Pending", tone: "warning" },
  FAILED: { label: "Failed", tone: "destructive" },
  REFUNDED: { label: "Refunded", tone: "neutral" },
  PARTIALLY_REFUNDED: { label: "Partially Refunded", tone: "neutral" },
};

export const INVOICE_STATUS_META: Record<InvoiceStatus, { label: string; tone: StatusTone }> = {
  PAID: { label: "Paid", tone: "success" },
  OPEN: { label: "Open", tone: "warning" },
  DRAFT: { label: "Draft", tone: "neutral" },
  VOID: { label: "Void", tone: "destructive" },
  UNCOLLECTABLE: { label: "Uncollectable", tone: "destructive" },
};

export const SUBSCRIPTION_STATUS_META: Record<
  SubscriptionStatus,
  { label: string; tone: StatusTone }
> = {
  ACTIVE: { label: "Active", tone: "success" },
  TRIALING: { label: "Trialing", tone: "info" },
  PAST_DUE: { label: "Past Due", tone: "warning" },
  CANCELED: { label: "Canceled", tone: "destructive" },
  EXPIRED: { label: "Expired", tone: "neutral" },
  PAUSED: { label: "Paused", tone: "warning" },
  INCOMPLETE: { label: "Incomplete", tone: "warning" },
};
