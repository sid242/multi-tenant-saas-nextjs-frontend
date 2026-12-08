import type { TableColumnDef } from "@/lib/hooks";

export type PlanColumnId =
  | "tier"
  | "pricing"
  | "capacity"
  | "quota"
  | "features"
  | "status"
  | "actions";

export const PLAN_COLUMNS: TableColumnDef<PlanColumnId>[] = [
  { id: "tier", label: "Tier Key & Name", canHide: false, defaultVisible: true },
  { id: "pricing", label: "Retail Pricing", canHide: true, defaultVisible: true },
  { id: "capacity", label: "Seat Capacity", canHide: true, defaultVisible: true },
  { id: "quota", label: "Cloud Storage Quota", canHide: true, defaultVisible: true },
  { id: "features", label: "Included Features", canHide: true, defaultVisible: true },
  { id: "status", label: "Status & Catalog", canHide: false, defaultVisible: true },
  { id: "actions", label: "Actions", canHide: false, defaultVisible: true },
];

export const PLAN_COLUMN_LABELS: Record<PlanColumnId, string> = {
  tier: "Tier Key & Name",
  pricing: "Retail Pricing",
  capacity: "Seat Capacity",
  quota: "Cloud Storage Quota",
  features: "Included Features",
  status: "Status & Catalog",
  actions: "Actions",
};
