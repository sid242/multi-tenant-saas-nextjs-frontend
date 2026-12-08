import type { TableColumnDef } from "@/lib/hooks";

export type UserColumnId =
  | "user"
  | "status"
  | "emailVerified"
  | "lastLogin"
  | "createdAt"
  | "actions";

export const USER_COLUMNS: TableColumnDef<UserColumnId>[] = [
  { id: "user", label: "User Account", canHide: false, defaultVisible: true },
  { id: "status", label: "Account Status", canHide: true, defaultVisible: true },
  { id: "emailVerified", label: "Email Verified", canHide: true, defaultVisible: true },
  { id: "lastLogin", label: "Last Login", canHide: true, defaultVisible: true },
  { id: "createdAt", label: "Registered", canHide: true, defaultVisible: true },
  { id: "actions", label: "Actions", canHide: false, defaultVisible: true },
];

export const USER_COLUMN_LABELS: Record<UserColumnId, string> = {
  user: "User Account",
  status: "Account Status",
  emailVerified: "Email Verified",
  lastLogin: "Last Login",
  createdAt: "Registered",
  actions: "Actions",
};
