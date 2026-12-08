import type { TableColumnDef } from "@/lib/hooks";

export type TenantColumnId =
  | "workspace"
  | "status"
  | "tier"
  | "owner"
  | "dbPool"
  | "createdAt"
  | "actions";

export const TENANT_COLUMNS: TableColumnDef<TenantColumnId>[] = [
  { id: "workspace", label: "Workspace", canHide: false, defaultVisible: true },
  { id: "status", label: "Status", canHide: true, defaultVisible: true },
  { id: "tier", label: "Tier & Capacity", canHide: true, defaultVisible: true },
  { id: "owner", label: "Primary Owner", canHide: true, defaultVisible: true },
  { id: "dbPool", label: "Database Pool", canHide: true, defaultVisible: true },
  { id: "createdAt", label: "Created", canHide: true, defaultVisible: true },
  { id: "actions", label: "Actions", canHide: false, defaultVisible: true },
];

export const TENANT_COLUMN_LABELS: Record<TenantColumnId, string> = {
  workspace: "Workspace",
  status: "Status",
  tier: "Tier & Capacity",
  owner: "Primary Owner",
  dbPool: "Database Pool",
  createdAt: "Created",
  actions: "Actions",
};
