import type { TableColumnDef } from "@/lib/hooks";

export type GeoDataColumnId =
  "id" | "name" | "localName" | "level" | "parent" | "sourceCode" | "source" | "status";

export const GEO_DATA_COLUMNS: TableColumnDef<GeoDataColumnId>[] = [
  { id: "id", label: "ID", canHide: true, defaultVisible: true },
  { id: "name", label: "Name", canHide: false, defaultVisible: true },
  { id: "localName", label: "Local Name", canHide: true, defaultVisible: true },
  { id: "level", label: "Level", canHide: false, defaultVisible: true },
  { id: "parent", label: "Parent", canHide: true, defaultVisible: true },
  { id: "sourceCode", label: "Source Code", canHide: true, defaultVisible: true },
  { id: "source", label: "Source", canHide: true, defaultVisible: true },
  { id: "status", label: "Status", canHide: true, defaultVisible: true },
];

export const GEO_DATA_COLUMN_LABELS: Record<GeoDataColumnId, string> = {
  id: "ID",
  name: "Name",
  localName: "Local Name",
  level: "Level",
  parent: "Parent",
  sourceCode: "Source Code",
  source: "Source",
  status: "Status",
};
