import { WORKSPACE_MODULES, type WorkspaceModuleKey } from "./optional-modules";
import { TENANT_PERMISSIONS, WHATSAPP_SETTINGS_PERMISSIONS } from "./permissions";

export type NavIcon =
  | "layout-dashboard"
  | "bar-chart"
  | "users"
  | "shield-check"
  | "palette"
  | "mail"
  | "folder"
  | "message-square"
  | "scroll-text"
  | "settings"
  | "life-buoy"
  | "circle"
  | "building"
  | "file-lock"
  | "key-round"
  | "message-circle"
  | "network"
  | "target"
  | "users-round"
  | "whatsapp"
  | "list-checks"
  | "calendar-days"
  | "folder-tree";

export interface NavItem {
  title: string;
  href?: string;
  icon?: NavIcon;
  badge?: string | number;
  disabled?: boolean;
  external?: boolean;
  items?: NavItem[];
  permission?: string | string[];
  module?: WorkspaceModuleKey;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

export const navSections: NavSection[] = [
  {
    title: "Overview",
    items: [
      {
        title: "Dashboard",
        href: "/dashboard",
        icon: "layout-dashboard",
      },
      {
        title: "Tasks",
        href: "/tasks",
        icon: "list-checks",
        permission: TENANT_PERMISSIONS.TASKS_READ,
      },
      {
        title: "Calendar",
        href: "/calendar",
        icon: "calendar-days",
        permission: TENANT_PERMISSIONS.TASKS_READ,
      },
      {
        title: "Analytics & Reports",
        href: "/analytics",
        icon: "bar-chart",
        permission: [
          TENANT_PERMISSIONS.ANALYTICS_READ,
          TENANT_PERMISSIONS.ACTIVITY_READ,
          TENANT_PERMISSIONS.REPORTS_READ,
        ],
      },
    ],
  },
  {
    title: "Workspace",
    items: [
      {
        title: "Team & Access",
        icon: "key-round",
        items: [
          {
            title: "Members",
            href: "/team",
            icon: "users",
            permission: TENANT_PERMISSIONS.MEMBERS_READ,
          },
          {
            title: "User Groups",
            href: "/groups",
            icon: "folder-tree",
            permission: TENANT_PERMISSIONS.GROUPS_READ,
          },
          {
            title: "Departments & Shifts",
            href: "/org",
            icon: "building",
            permission: [TENANT_PERMISSIONS.DEPARTMENTS_READ, TENANT_PERMISSIONS.SHIFTS_READ],
          },
          {
            title: "Org Hierarchy",
            href: "/hierarchy",
            icon: "network",
            permission: TENANT_PERMISSIONS.HIERARCHY_READ,
          },
          {
            title: "Roles & Permissions",
            href: "/roles",
            icon: "shield-check",
            permission: TENANT_PERMISSIONS.ROLES_READ,
          },
          {
            title: "Access Policies",
            href: "/policies",
            icon: "file-lock",
            permission: TENANT_PERMISSIONS.POLICIES_READ,
          },
        ],
      },
      ...Object.values(WORKSPACE_MODULES).map(({ navigation }) => navigation),
      {
        title: "Team Chat",
        href: "/chat",
        icon: "message-square",
        permission: TENANT_PERMISSIONS.CHAT_READ,
      },
      {
        title: "WhatsApp Business",
        href: "/whatsapp",
        icon: "whatsapp",
        permission: WHATSAPP_SETTINGS_PERMISSIONS,
      },
      {
        title: "Files",
        href: "/files",
        icon: "folder",
        permission: TENANT_PERMISSIONS.FILES_READ,
      },
      {
        title: "Email Templates",
        href: "/email-templates",
        icon: "mail",
        permission: TENANT_PERMISSIONS.EMAIL_TEMPLATES_READ,
      },
    ],
  },
  {
    title: "Administration",
    items: [
      {
        title: "Audit Logs",
        href: "/audit-logs",
        icon: "scroll-text",
        permission: TENANT_PERMISSIONS.AUDIT_READ,
      },
      {
        title: "Help & Support",
        href: "/support",
        icon: "life-buoy",
        permission: TENANT_PERMISSIONS.SUPPORT_READ,
      },
      {
        title: "Settings",
        href: "/settings",
        icon: "settings",
      },
    ],
  },
];

export const siteConfig = {
  name: "Foundation",
  description: "A scalable Next.js application foundation.",
  navSections,
  // Backward compatibility flat list
  nav: [
    { title: "Dashboard", href: "/dashboard", icon: "layout-dashboard" as const },
    { title: "Team", href: "/team", icon: "users" as const },
    { title: "User Groups", href: "/groups", icon: "folder-tree" as const },
    { title: "Roles & Permissions", href: "/roles", icon: "shield-check" as const },
    { title: "Files", href: "/files", icon: "folder" as const },
    { title: "Email Templates", href: "/email-templates", icon: "mail" as const },
    { title: "Audit Logs", href: "/audit-logs", icon: "scroll-text" as const },
    { title: "Settings", href: "/settings", icon: "settings" as const },
  ],
} as const;
