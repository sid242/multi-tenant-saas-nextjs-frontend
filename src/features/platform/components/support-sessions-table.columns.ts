import type { TableColumnDef } from "@/lib/hooks";

export type SupportSessionColumnId =
  | "session"
  | "tenant"
  | "impersonated"
  | "reason"
  | "status"
  | "started"
  | "actions";

export const SUPPORT_SESSION_COLUMNS: TableColumnDef<SupportSessionColumnId>[] = [
  { id: "session", label: "Session ID / Operator", canHide: false, defaultVisible: true },
  { id: "tenant", label: "Customer Tenant", canHide: true, defaultVisible: true },
  { id: "impersonated", label: "Impersonated Member", canHide: true, defaultVisible: true },
  { id: "reason", label: "Stated Justification", canHide: true, defaultVisible: true },
  { id: "status", label: "Status & Window", canHide: true, defaultVisible: true },
  { id: "started", label: "Started", canHide: true, defaultVisible: true },
  { id: "actions", label: "Action", canHide: false, defaultVisible: true },
];

export const SUPPORT_SESSION_COLUMN_LABELS: Record<SupportSessionColumnId, string> = {
  session: "Session ID / Operator",
  tenant: "Customer Tenant",
  impersonated: "Impersonated Member",
  reason: "Stated Justification",
  status: "Status & Window",
  started: "Started",
  actions: "Action",
};
