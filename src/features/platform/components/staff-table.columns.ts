import type { TableColumnDef } from "@/lib/hooks";

export type StaffColumnId = "member" | "role" | "status" | "lastLogin" | "createdAt" | "actions";

export const STAFF_COLUMNS: TableColumnDef<StaffColumnId>[] = [
  { id: "member", label: "Staff Member", canHide: false, defaultVisible: true },
  { id: "role", label: "Platform Role", canHide: true, defaultVisible: true },
  { id: "status", label: "Status", canHide: true, defaultVisible: true },
  { id: "lastLogin", label: "Last Login", canHide: true, defaultVisible: true },
  { id: "createdAt", label: "Created", canHide: true, defaultVisible: true },
  { id: "actions", label: "Actions", canHide: false, defaultVisible: true },
];

export const STAFF_COLUMN_LABELS: Record<StaffColumnId, string> = {
  member: "Staff Member",
  role: "Platform Role",
  status: "Status",
  lastLogin: "Last Login",
  createdAt: "Created",
  actions: "Actions",
};
