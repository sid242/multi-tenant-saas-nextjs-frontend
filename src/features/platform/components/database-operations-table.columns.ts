import type { TableColumnDef } from "@/lib/hooks";

export type DatabaseColumnId =
  | "workspace"
  | "strategy"
  | "provisioning"
  | "region"
  | "schemaVersion"
  | "health"
  | "migration"
  | "actions";

export const DATABASE_COLUMNS: TableColumnDef<DatabaseColumnId>[] = [
  { id: "workspace", label: "Tenant Workspace", canHide: false, defaultVisible: true },
  { id: "strategy", label: "Strategy", canHide: true, defaultVisible: true },
  { id: "provisioning", label: "Provisioning Status", canHide: true, defaultVisible: true },
  { id: "region", label: "Region", canHide: true, defaultVisible: true },
  { id: "schemaVersion", label: "Schema Version", canHide: true, defaultVisible: true },
  { id: "health", label: "Health & Ping", canHide: true, defaultVisible: true },
  { id: "migration", label: "Last Migration", canHide: true, defaultVisible: true },
  { id: "actions", label: "Actions", canHide: false, defaultVisible: true },
];
