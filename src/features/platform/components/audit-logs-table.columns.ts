import type { TableColumnDef } from "@/lib/hooks";

export type AuditLogColumnId =
  | "timestamp"
  | "actor"
  | "action"
  | "target"
  | "origin"
  | "payload";

export const AUDIT_LOG_COLUMNS: TableColumnDef<AuditLogColumnId>[] = [
  { id: "timestamp", label: "Timestamp", canHide: false, defaultVisible: true },
  { id: "actor", label: "Staff Actor", canHide: true, defaultVisible: true },
  { id: "action", label: "Action", canHide: false, defaultVisible: true },
  { id: "target", label: "Target Scope", canHide: true, defaultVisible: true },
  { id: "origin", label: "Client Origin", canHide: true, defaultVisible: true },
  { id: "payload", label: "Payload", canHide: false, defaultVisible: true },
];

export const AUDIT_LOG_COLUMN_LABELS: Record<AuditLogColumnId, string> = {
  timestamp: "Timestamp",
  actor: "Staff Actor",
  action: "Action",
  target: "Target Scope",
  origin: "Client Origin",
  payload: "Payload",
};
