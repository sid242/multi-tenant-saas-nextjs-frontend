/**
 * Global Permission Constants
 *
 * This central configuration defines all permission keys used across the application.
 * Placing them in `@/config` ensures they are accessible by all architectural layers
 * (config, lib, components, features, and app routes) without violating ESLint boundary rules.
 */

export const TENANT_PERMISSIONS = {
  // Workspaces
  TENANTS_READ: "tenants:read",
  TENANTS_UPDATE: "tenants:update",
  TENANTS_DELETE: "tenants:delete",
  BILLING_READ: "billing:read",
  BILLING_MANAGE: "billing:manage",

  // Members & Teams
  MEMBER_ADDRESSES_READ: "member-addresses:read",
  MEMBER_ADDRESSES_UPDATE: "member-addresses:update",
  MEMBERS_READ: "members:read",
  MEMBERS_INVITE: "members:invite",
  MEMBERS_UPDATE: "members:update",
  MEMBERS_DELETE: "members:delete",

  // User Groups
  GROUPS_READ: "groups:read",
  GROUPS_CREATE: "groups:create",
  GROUPS_UPDATE: "groups:update",
  GROUPS_DELETE: "groups:delete",
  GROUPS_MANAGE_MEMBERS: "groups:manage-members",
  GROUPS_ASSIGN_ROLES: "groups:assign-roles",

  // Organization, Shifts, Member Scopes & Reporting Hierarchy
  DEPARTMENTS_READ: "departments:read",
  DEPARTMENTS_CREATE: "departments:create",
  DEPARTMENTS_UPDATE: "departments:update",
  DEPARTMENTS_DELETE: "departments:delete",
  SHIFTS_READ: "shifts:read",
  SHIFTS_CREATE: "shifts:create",
  SHIFTS_UPDATE: "shifts:update",
  SHIFTS_DELETE: "shifts:delete",
  MEMBER_SCOPES_READ: "member-scopes:read",
  MEMBER_SCOPES_UPDATE: "member-scopes:update",
  HIERARCHY_READ: "hierarchy:read",
  HIERARCHY_UPDATE: "hierarchy:update",

  // Dynamic RBAC Roles & PBAC Policies
  ROLES_READ: "roles:read",
  ROLES_CREATE: "roles:create",
  ROLES_UPDATE: "roles:update",
  ROLES_DELETE: "roles:delete",
  ROLES_ASSIGN: "roles:assign",
  POLICIES_READ: "roles:read",
  POLICIES_UPDATE: "roles:update",

  // CRM Leads
  LEADS_READ: "leads:read",
  LEADS_CREATE: "leads:create",
  LEADS_UPDATE: "leads:update",
  LEADS_DELETE: "leads:delete",

  // Modules & Permissions
  MODULES_READ: "modules:read",
  MODULES_MANAGE: "modules:manage",
  PERMISSIONS_MANAGE: "permissions:manage",

  // File Storage (supports both files:write and files:upload)
  FILES_READ: "files:read",
  FILES_UPLOAD: "files:create",
  FILES_UPDATE: "files:update",
  FILES_SHARE: "files:share",
  FILES_DELETE: "files:delete",

  // Audit Logs & Access Simulator
  AUDIT_READ: "audit:read",
  AUDIT_EXPORT: "audit:export",
  AUDIT_POLICY_MANAGE: "audit:retention:manage",
  ACCESS_READ: "access:read",
  ACCESS_SIMULATE: "access:simulate",

  // Addresses & Locations
  ADDRESSES_READ: "addresses:read",
  ADDRESSES_WRITE: "addresses:write",
  ADDRESSES_DELETE: "addresses:delete",

  // Email Templates
  EMAIL_TEMPLATES_READ: "email-templates:read",
  EMAIL_TEMPLATES_WRITE: "email-templates:write",
  EMAIL_TEMPLATES_DELETE: "email-templates:delete",

  // Developers, API Keys & Webhooks
  API_KEYS_READ: "api_keys:read",
  API_KEYS_WRITE: "api_keys:manage",
  API_KEYS_MANAGE: "api_keys:manage",
  WEBHOOKS_READ: "webhooks:read",
  WEBHOOKS_WRITE: "webhooks:manage",
  WEBHOOKS_MANAGE: "webhooks:manage",

  // Analytics, Usage & Reports
  ANALYTICS_READ: "analytics:read",
  USAGE_READ: "usage:read",
  ACTIVITY_READ: "activity:read",
  REPORTS_READ: "reports:read",
  REPORTS_CREATE: "reports:create",
  REPORTS_RUN: "reports:run",

  // Onboarding, Support & Feedback
  ONBOARDING_READ: "onboarding:read",
  ONBOARDING_UPDATE: "onboarding:update",
  SUPPORT_READ: "support:read",
  SUPPORT_CREATE: "support:create",
  SUPPORT_REPLY: "support:reply",
  FEEDBACK_CREATE: "feedback:create",

  // Team Chat
  CHAT_READ: "chat:read",
  CHAT_WRITE: "chat:write",
  CHAT_MANAGE: "chat:manage",

  // WhatsApp Business Platform
  WHATSAPP_ACCOUNT_READ: "whatsapp:account:read",
  WHATSAPP_ACCOUNT_MANAGE: "whatsapp:account:manage",
  WHATSAPP_PHONE_NUMBER_READ: "whatsapp:phone-number:read",
  WHATSAPP_PHONE_NUMBER_MANAGE: "whatsapp:phone-number:manage",
  WHATSAPP_TEMPLATE_READ: "whatsapp:template:read",
  WHATSAPP_TEMPLATE_WRITE: "whatsapp:template:write",
  WHATSAPP_TEMPLATE_SUBMIT: "whatsapp:template:submit",
  WHATSAPP_TEMPLATE_DELETE: "whatsapp:template:delete",
  WHATSAPP_MESSAGE_READ: "whatsapp:message:read",
  WHATSAPP_MESSAGE_SEND: "whatsapp:message:send",
  WHATSAPP_CONTACT_READ: "whatsapp:contact:read",
  WHATSAPP_CONTACT_MANAGE: "whatsapp:contact:manage",
  WHATSAPP_CONVERSATION_READ: "whatsapp:conversation:read",
  WHATSAPP_CONVERSATION_REPLY: "whatsapp:conversation:reply",
  WHATSAPP_CONVERSATION_ASSIGN: "whatsapp:conversation:assign",
  WHATSAPP_CAMPAIGN_READ: "whatsapp:campaign:read",
  WHATSAPP_CAMPAIGN_WRITE: "whatsapp:campaign:write",
  WHATSAPP_CAMPAIGN_MANAGE: "whatsapp:campaign:manage",
  WHATSAPP_USAGE_READ: "whatsapp:usage:read",

  // Tasks & Calendar (same 7 keys across tenant and platform)
  TASKS_READ: "tasks:read",
  TASKS_CREATE: "tasks:create",
  TASKS_UPDATE: "tasks:update",
  TASKS_DELETE: "tasks:delete",
  TASKS_ASSIGN: "tasks:assign",
  TASKS_COMMENT: "tasks:comment",
  TASKS_MANAGE: "tasks:manage",
} as const;

export type TenantPermissionKey = (typeof TENANT_PERMISSIONS)[keyof typeof TENANT_PERMISSIONS];

export const WHATSAPP_TAB_PERMISSIONS = {
  overview: TENANT_PERMISSIONS.WHATSAPP_ACCOUNT_READ,
  account: TENANT_PERMISSIONS.WHATSAPP_ACCOUNT_READ,
  "phone-numbers": TENANT_PERMISSIONS.WHATSAPP_PHONE_NUMBER_READ,
  templates: TENANT_PERMISSIONS.WHATSAPP_TEMPLATE_READ,
  conversations: TENANT_PERMISSIONS.WHATSAPP_CONVERSATION_READ,
  messages: TENANT_PERMISSIONS.WHATSAPP_MESSAGE_READ,
  campaigns: TENANT_PERMISSIONS.WHATSAPP_CAMPAIGN_READ,
  contacts: TENANT_PERMISSIONS.WHATSAPP_CONTACT_READ,
  usage: TENANT_PERMISSIONS.WHATSAPP_USAGE_READ,
} as const;

export type WhatsAppTab = keyof typeof WHATSAPP_TAB_PERMISSIONS;
export const WHATSAPP_SETTINGS_PERMISSIONS = [...new Set(Object.values(WHATSAPP_TAB_PERMISSIONS))];

export const PLATFORM_PERMISSION_KEYS = {
  BILLING_GRANT_PLAN: "billing:grant_plan",
  COUPONS_READ: "coupons:read",
  COUPONS_CREATE: "coupons:create",
  COUPONS_UPDATE: "coupons:update",
  COUPONS_DELETE: "coupons:delete",
  BLOG_READ: "blog:read",
  BLOG_CREATE: "blog:create",
  BLOG_UPDATE: "blog:update",
  BLOG_PUBLISH: "blog:publish",
  BLOG_SCHEDULE: "blog:schedule",
  BLOG_REVIEW: "blog:review",
  BLOG_DELETE: "blog:delete",
  BLOG_TAXONOMY: "blog:manage_taxonomy",
  BLOG_AUTHORS: "blog:manage_authors",
  BLOG_MEDIA: "blog:manage_media",

  FAQ_READ: "faq:read",
  FAQ_CREATE: "faq:create",
  FAQ_UPDATE: "faq:update",
  FAQ_PUBLISH: "faq:publish",

  ANNOUNCEMENTS_READ: "announcements:read",
  ANNOUNCEMENTS_MANAGE: "announcements:manage",

  STAFF_READ: "platform_staff:read",
  STAFF_CREATE: "platform_staff:create",
  STAFF_UPDATE: "platform_staff:update",
  STAFF_DISABLE: "platform_staff:disable",
  STAFF_SUSPEND: "platform_staff:disable",

  GROUPS_READ: "platform_groups:read",
  GROUPS_CREATE: "platform_groups:create",
  GROUPS_UPDATE: "platform_groups:update",
  GROUPS_DELETE: "platform_groups:delete",
  GROUPS_MANAGE_MEMBERS: "platform_groups:manage_members",

  USERS_READ: "platform_users:read",
  USERS_UPDATE: "platform_users:update",
  USERS_SUSPEND: "platform_users:suspend",

  ROLES_READ: "platform_roles:read",
  ROLES_MANAGE: "platform_roles:manage",
  PERMISSIONS_READ: "platform_permissions:read",

  TENANTS_READ: "tenants:read",
  TENANTS_CREATE: "tenants:create",
  TENANTS_MANAGE: "tenants:manage",
  TENANTS_SUSPEND: "tenants:suspend",
  TENANTS_DELETE: "tenants:delete",

  SUPPORT_START: "tenant_support:start",
  SUPPORT_APPROVE: "tenant_support:approve",
  SUPPORT_WRITE: "tenant_support:write",
  SUPPORT_IMPERSONATE: "tenant_support:impersonate",
  SUPPORT_END: "tenant_support:end",

  BILLING_READ: "billing:read",
  BILLING_MANAGE: "billing:manage",

  AUDIT_READ: "platform_audit:read",
  HEALTH_READ: "system_health:read",
  DATABASE_OPERATE: "database:operate",
  METRICS_READ: "platform_metrics:read",
  SUPPORT_TICKETS_READ: "support_tickets:read",
  SUPPORT_TICKETS_MANAGE: "support_tickets:manage",
  FEEDBACK_READ: "feedback:read",

  // Internal Platform Staff Chat
  CHAT_READ: "platform_chat:read",
  CHAT_WRITE: "platform_chat:write",
  CHAT_MANAGE: "platform_chat:manage",

  // Geo Reference Data
  GEO_READ: "geo:read",

  // Platform Task Management & Calendar (same 7 keys in separate catalogue)
  TASKS_READ: "tasks:read",
  TASKS_CREATE: "tasks:create",
  TASKS_UPDATE: "tasks:update",
  TASKS_DELETE: "tasks:delete",
  TASKS_ASSIGN: "tasks:assign",
  TASKS_COMMENT: "tasks:comment",
  TASKS_MANAGE: "tasks:manage",
  EMAIL_TEMPLATES_READ: "platform_email_templates:read",
  EMAIL_TEMPLATES_MANAGE: "platform_email_templates:manage",
  WHATSAPP_READ: "platform_whatsapp:read",
  WHATSAPP_MANAGE: "platform_whatsapp:manage",
} as const;

export type PlatformPermissionKey =
  (typeof PLATFORM_PERMISSION_KEYS)[keyof typeof PLATFORM_PERMISSION_KEYS];
