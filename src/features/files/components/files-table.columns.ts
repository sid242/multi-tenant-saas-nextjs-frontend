import type { TableColumnDef } from "@/lib/hooks";

export type FileColumnId = "name" | "size" | "status" | "added" | "actions";

export const FILE_COLUMNS: TableColumnDef<FileColumnId>[] = [
  { id: "name", label: "Name", canHide: false, defaultVisible: true },
  { id: "size", label: "Size", canHide: true, defaultVisible: true },
  { id: "status", label: "Status", canHide: true, defaultVisible: true },
  { id: "added", label: "Date Added", canHide: true, defaultVisible: true },
  { id: "actions", label: "Actions", canHide: false, defaultVisible: true },
];

export const FILE_COLUMN_CONFIG: Record<FileColumnId, { label: string; className?: string }> = {
  name: { label: "Name" },
  size: { label: "Size" },
  status: { label: "Status" },
  added: { label: "Added" },
  actions: { label: "Actions", className: "text-right" },
};
