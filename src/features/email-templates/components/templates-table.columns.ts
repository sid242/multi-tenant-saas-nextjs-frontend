import type { TableColumnDef } from "@/lib/hooks";

export type TemplateColumnId =
  | "name"
  | "subject"
  | "category"
  | "status"
  | "variables"
  | "updatedAt"
  | "actions";

export const TEMPLATE_COLUMNS: TableColumnDef<TemplateColumnId>[] = [
  { id: "name", label: "Template & Slug", canHide: false, defaultVisible: true },
  { id: "subject", label: "Subject Line", canHide: true, defaultVisible: true },
  { id: "category", label: "Category", canHide: true, defaultVisible: true },
  { id: "status", label: "Status", canHide: true, defaultVisible: true },
  { id: "variables", label: "Variables", canHide: true, defaultVisible: true },
  { id: "updatedAt", label: "Updated", canHide: true, defaultVisible: true },
  { id: "actions", label: "Actions", canHide: false, defaultVisible: true },
];

export const TEMPLATE_COLUMN_LABELS: Record<TemplateColumnId, string> = {
  name: "Template & Slug",
  subject: "Subject Line",
  category: "Category",
  status: "Status",
  variables: "Variables",
  updatedAt: "Updated",
  actions: "Actions",
};
