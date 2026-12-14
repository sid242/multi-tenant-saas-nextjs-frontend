import {
  Building2,
  CalendarDays,
  CreditCard,
  Database,
  FileText,
  FolderTree,
  Headset,
  HelpCircle,
  Image,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Receipt,
  Shield,
  ShieldCheck,
  Tags,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

import { PLATFORM_ROUTES } from "@/config/routes";

import { PLATFORM_PERMISSION_KEYS } from "./permissions";

export interface NavItemConfig {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  permission: string | string[];
  items?: NavItemConfig[];
}

export interface NavGroup {
  title: string;
  items: NavItemConfig[];
}

export const PLATFORM_NAV_GROUPS: NavGroup[] = [
  {
    title: "Core & Telemetry",
    items: [
      {
        href: PLATFORM_ROUTES.DASHBOARD,
        label: "Overview",
        description: "System KPIs, telemetry & operations control",
        icon: LayoutDashboard,
        permission: PLATFORM_PERMISSION_KEYS.TENANTS_READ,
      },
      {
        href: PLATFORM_ROUTES.TENANTS,
        label: "Workspaces",
        description: "Customer organizations, databases & status",
        icon: Building2,
        permission: PLATFORM_PERMISSION_KEYS.TENANTS_READ,
      },
      {
        href: PLATFORM_ROUTES.CHAT,
        label: "Team Chat",
        description: "Internal operator channels & direct messages",
        icon: MessageSquare,
        permission: PLATFORM_PERMISSION_KEYS.CHAT_READ,
      },
      {
        href: PLATFORM_ROUTES.TASKS,
        label: "Tasks",
        description: "Track and assign internal platform tasks",
        icon: ListChecks,
        permission: PLATFORM_PERMISSION_KEYS.TASKS_READ,
      },
      {
        href: PLATFORM_ROUTES.CALENDAR,
        label: "Calendar",
        description: "Schedule and track platform task deadlines",
        icon: CalendarDays,
        permission: PLATFORM_PERMISSION_KEYS.TASKS_READ,
      },
      {
        href: PLATFORM_ROUTES.DATABASE_OPERATIONS,
        label: "Database Operations",
        description: "Provisioning, dedicated migration & schema health",
        icon: Database,
        permission: PLATFORM_PERMISSION_KEYS.HEALTH_READ,
      },
      {
        href: PLATFORM_ROUTES.PLANS,
        label: "Plans & Tiers",
        description: "Multi-tenant tiers, seat limits & quotas",
        icon: Layers,
        permission: PLATFORM_PERMISSION_KEYS.BILLING_READ,
      },
      {
        href: PLATFORM_ROUTES.GEO,
        label: "Geo Data",
        description: "Browse countries, states, districts, cities & PIN codes",
        icon: MapPin,
        permission: PLATFORM_PERMISSION_KEYS.GEO_READ,
      },
    ],
  },
  {
    title: "Billing & Revenue",
    items: [
      {
        href: PLATFORM_ROUTES.PAYMENTS,
        label: "Payments & Refunds",
        description: "Razorpay & manual transactions, modes & refunds",
        icon: CreditCard,
        permission: PLATFORM_PERMISSION_KEYS.BILLING_READ,
      },
      {
        href: PLATFORM_ROUTES.INVOICES,
        label: "Invoices",
        description: "GST-itemized workspace invoices & statements",
        icon: Receipt,
        permission: PLATFORM_PERMISSION_KEYS.BILLING_READ,
      },
      {
        label: "Coupons",
        href: PLATFORM_ROUTES.COUPONS,
        icon: CreditCard,
        description: "Discount codes and redemption history",
        permission: PLATFORM_PERMISSION_KEYS.COUPONS_READ,
      },
      {
        href: PLATFORM_ROUTES.SUBSCRIPTIONS,
        label: "Subscriptions",
        description: "Active, trialing & past-due tenant subscriptions",
        icon: Layers,
        permission: PLATFORM_PERMISSION_KEYS.BILLING_READ,
      },
    ],
  },
  {
    title: "CMS",
    items: [
      {
        href: PLATFORM_ROUTES.BLOG,
        label: "Blog",
        description: "Editorial posts, media library, categories, tags & authors",
        icon: FileText,
        permission: [
          PLATFORM_PERMISSION_KEYS.BLOG_READ,
          PLATFORM_PERMISSION_KEYS.BLOG_MEDIA,
          PLATFORM_PERMISSION_KEYS.BLOG_TAXONOMY,
          PLATFORM_PERMISSION_KEYS.BLOG_AUTHORS,
        ],
        items: [
          {
            href: PLATFORM_ROUTES.BLOG,
            label: "Blog Posts",
            description: "Editorial drafts, reviews & publication",
            icon: FileText,
            permission: PLATFORM_PERMISSION_KEYS.BLOG_READ,
          },
          {
            href: PLATFORM_ROUTES.BLOG_MEDIA,
            label: "Media Library",
            description: "Editorial images and media assets",
            icon: Image,
            permission: PLATFORM_PERMISSION_KEYS.BLOG_MEDIA,
          },
          {
            href: `${PLATFORM_ROUTES.BLOG_TAXONOMY}?tab=categories`,
            label: "Categories",
            description: "Organize blog posts by category",
            icon: FolderTree,
            permission: PLATFORM_PERMISSION_KEYS.BLOG_TAXONOMY,
          },
          {
            href: `${PLATFORM_ROUTES.BLOG_TAXONOMY}?tab=tags`,
            label: "Tags",
            description: "Manage blog topic tags",
            icon: Tags,
            permission: PLATFORM_PERMISSION_KEYS.BLOG_TAXONOMY,
          },
          {
            href: `${PLATFORM_ROUTES.BLOG_TAXONOMY}?tab=authors`,
            label: "Authors",
            description: "Manage blog author profiles",
            icon: Users,
            permission: PLATFORM_PERMISSION_KEYS.BLOG_AUTHORS,
          },
        ],
      },
      {
        href: PLATFORM_ROUTES.FAQS,
        label: "Dynamic FAQs",
        description: "Manage localized marketing & help FAQs",
        icon: HelpCircle,
        permission: PLATFORM_PERMISSION_KEYS.FAQ_READ,
      },
      {
        href: PLATFORM_ROUTES.ANNOUNCEMENTS,
        label: "Announcements",
        description: "Workspace banners & product changelog",
        icon: Megaphone,
        permission: PLATFORM_PERMISSION_KEYS.ANNOUNCEMENTS_READ,
      },
    ],
  },
  {
    title: "Messaging & Templates",
    items: [
      {
        href: PLATFORM_ROUTES.EMAIL_TEMPLATES,
        label: "Email Templates",
        description: "Platform & cross-tenant email templates and delivery logs",
        icon: Mail,
        permission: PLATFORM_PERMISSION_KEYS.EMAIL_TEMPLATES_READ,
      },
      {
        href: PLATFORM_ROUTES.WHATSAPP,
        label: "WhatsApp Business",
        description: "Platform WABA, phone numbers, templates & tenant oversight",
        icon: MessageCircle,
        permission: PLATFORM_PERMISSION_KEYS.WHATSAPP_READ,
      },
    ],
  },
  {
    title: "Governance & Access",
    items: [
      {
        href: PLATFORM_ROUTES.STAFF,
        label: "Staff Directory",
        description: "Manage internal operator accounts & status",
        icon: Users,
        permission: PLATFORM_PERMISSION_KEYS.STAFF_READ,
      },
      {
        href: PLATFORM_ROUTES.GROUPS,
        label: "Staff Groups",
        description: "Staff user groups and operator teams",
        icon: FolderTree,
        permission: PLATFORM_PERMISSION_KEYS.GROUPS_READ,
      },
      {
        href: PLATFORM_ROUTES.USERS,
        label: "User Accounts",
        description: "Customer accounts, status & suspension",
        icon: UserCheck,
        permission: PLATFORM_PERMISSION_KEYS.USERS_READ,
      },
      {
        href: PLATFORM_ROUTES.ROLES,
        label: "Roles & Matrix",
        description: "System & custom resource:action catalogue",
        icon: ShieldCheck,
        permission: PLATFORM_PERMISSION_KEYS.ROLES_READ,
      },
      {
        href: PLATFORM_ROUTES.POLICIES,
        label: "Access Policies",
        description: "Dynamic PBAC attribute policies for operators",
        icon: Shield,
        permission: PLATFORM_PERMISSION_KEYS.ROLES_READ,
      },
    ],
  },
  {
    title: "Customer Support",
    items: [
      {
        href: PLATFORM_ROUTES.SUPPORT,
        label: "Support & Feedback",
        description: "Incoming customer support tickets & in-app user feedback",
        icon: Headset,
        permission: [
          PLATFORM_PERMISSION_KEYS.SUPPORT_TICKETS_READ,
          PLATFORM_PERMISSION_KEYS.FEEDBACK_READ,
        ],
      },
      {
        href: PLATFORM_ROUTES.SUPPORT_SESSIONS,
        label: "Support Sessions",
        description: "Time-bound, audited tenant delegation",
        icon: LifeBuoy,
        permission: [PLATFORM_PERMISSION_KEYS.SUPPORT_START, PLATFORM_PERMISSION_KEYS.SUPPORT_END],
      },
    ],
  },
  {
    title: "Security & Auditing",
    items: [
      {
        href: PLATFORM_ROUTES.AUDIT_LOGS,
        label: "Audit Trail",
        description: "Immutable compliance & security logs",
        icon: FileText,
        permission: PLATFORM_PERMISSION_KEYS.AUDIT_READ,
      },
    ],
  },
];
