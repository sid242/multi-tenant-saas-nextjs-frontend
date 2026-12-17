/**
 * Centralized Application Routes Dictionary.
 *
 * Provides type-safe route paths for Auth, Platform, and Tenant scopes.
 * Using these constants prevents typo regressions and simplifies path refactoring.
 */

export const AUTH_ROUTES = {
  LOGIN: "/login",
  REGISTER: "/register",
  FORGOT_PASSWORD: "/forgot-password",
  RESET_PASSWORD: "/reset-password",
  MAGIC_LINK: "/magic-link",
  VERIFY_EMAIL: "/verify-email",
  ACCEPT_INVITE: "/accept-invite",
  SELECT_WORKSPACE: "/select-workspace",
  CREATE_WORKSPACE: "/onboarding/create-workspace",
  TENANT_SUSPENDED: "/tenant-suspended",
  PRICING: "/pricing",
} as const;

export const PLATFORM_ROUTES = {
  BLOG: "/platform/blog",
  BLOG_NEW: "/platform/blog/new",
  BLOG_MEDIA: "/platform/blog/media",
  BLOG_CATEGORY_NEW: "/platform/blog/taxonomy/categories/new",
  BLOG_CATEGORY_EDIT: (id: string) =>
    `/platform/blog/taxonomy/categories/${encodeURIComponent(id)}/edit`,
  BLOG_TAXONOMY: "/platform/blog/taxonomy",
  FAQS: "/platform/faqs",
  ANNOUNCEMENTS: "/platform/announcements",
  BLOG_PREVIEW: (id: string) => `/platform/blog/${encodeURIComponent(id)}/preview`,
  BLOG_EDIT: (id: string) => `/platform/blog/${encodeURIComponent(id)}/edit`,
  ROOT: "/platform",
  LOGIN: "/platform/login",
  RESET_PASSWORD: "/platform/reset-password",
  ENROLL_TWO_FACTOR: "/platform/enroll-2fa",
  DASHBOARD: "/platform/dashboard",
  NOTIFICATIONS: "/platform/notifications",
  TENANTS: "/platform/tenants",
  TENANT_NEW: "/platform/tenants/new",
  TENANT_DETAIL: (id: string) => `/platform/tenants/${id}` as const,
  DATABASE_OPERATIONS: "/platform/database-operations",
  PLANS: "/platform/plans",
  PLAN_NEW: "/platform/plans/new",
  PLAN_EDIT: (id: string) => `/platform/plans/${id}/edit` as const,
  PAYMENTS: "/platform/payments",
  INVOICES: "/platform/invoices",
  SUBSCRIPTIONS: "/platform/subscriptions",
  COUPONS: "/platform/coupons",
  COUPON_NEW: "/platform/coupons/new",
  COUPON_EDIT: (id: string) => `/platform/coupons/${encodeURIComponent(id)}/edit`,
  SUBSCRIPTION_GRANT: "/platform/subscriptions/grant",
  ROLES: "/platform/roles",
  ROLE_NEW: "/platform/roles/new",
  ROLE_EDIT: (id: string) => `/platform/roles/${id}/edit` as const,
  STAFF: "/platform/staff",
  STAFF_NEW: "/platform/staff/new",
  POLICIES: "/platform/policies",
  POLICY_NEW: "/platform/policies/new",
  POLICY_DETAIL: (policyId: string) => `/platform/policies/${policyId}` as const,
  POLICY_EDIT: (policyId: string) => `/platform/policies/${policyId}/edit` as const,
  GROUPS: "/platform/groups",
  GROUP_NEW: "/platform/groups/new",
  GROUP_DETAIL: (id: string) => `/platform/groups/${id}` as const,
  GROUP_EDIT: (id: string) => `/platform/groups/${id}/edit` as const,
  USERS: "/platform/users",
  GEO: "/platform/geo",
  AUDIT_LOGS: "/platform/audit-logs",
  SUPPORT: "/platform/support",
  SUPPORT_SESSIONS: "/platform/support-sessions",
  SUPPORT_SESSION_NEW: "/platform/support-sessions/new",
  CHAT: "/platform/chat",
  TASKS: "/platform/tasks",
  CALENDAR: "/platform/calendar",
  EMAIL_TEMPLATES: "/platform/email-templates",
  WHATSAPP: "/platform/whatsapp",
  ACCOUNT: "/platform/account",
  SETTINGS_NOTIFICATIONS: "/platform/settings/notifications",
} as const;

/**
 * Relative paths for tenant navigation.
 * These are resolved via useTenantHref(path) or tenantHref(ctx, path)
 * to automatically prepend `/w/{slug}` on path mode or remain unprefixed on subdomain mode.
 */
export const TENANT_PATHS = {
  DASHBOARD: "/dashboard",
  TASKS: "/tasks",
  CALENDAR: "/calendar",
  LEADS: "/leads",
  LEAD_NEW: "/leads/new",
  LEAD_DETAIL: (id: string) => `/leads/${id}` as const,
  LEAD_EDIT: (id: string) => `/leads/${id}/edit` as const,
  FILES: "/files",
  CHAT: "/chat",
  NOTIFICATIONS: "/notifications",
  ROLES: "/roles",
  GROUPS: "/groups",
  ORG: "/org",
  HIERARCHY: "/hierarchy",
  GROUP_NEW: "/groups/new",
  GROUP_DETAIL: (id: string) => `/groups/${id}` as const,
  GROUP_EDIT: (id: string) => `/groups/${id}/edit` as const,
  TEAM: "/team",
  MEMBER_ADDRESSES: (memberId: string) =>
    `/team/${encodeURIComponent(memberId)}/addresses` as const,
  BILLING: "/billing",
  BRANDING: "/branding",
  AUDIT_LOGS: "/audit-logs",
  POLICIES: "/policies",
  POLICY_NEW: "/policies/new",
  POLICY_EDIT: (id: string) => `/policies/${id}/edit` as const,
  EMAIL_TEMPLATES: "/email-templates",
  EMAIL_TEMPLATE_NEW: "/email-templates/new",
  EMAIL_TEMPLATE_DETAIL: (id: string) => `/email-templates/${id}` as const,
  EMAIL_TEMPLATE_EDIT: (id: string) => `/email-templates/${id}/edit` as const,
  SETTINGS: "/settings",
  SETTINGS_PROFILE: "/settings/profile",
  SETTINGS_NOTIFICATIONS: "/settings/notifications",
  SETTINGS_WORKSPACE: "/settings/workspace",
  SETTINGS_SECURITY: "/settings/security",
  SETTINGS_ACCESS: "/settings/access",
  SETTINGS_DEVELOPER: "/settings/developer",
  SETTINGS_EMAIL: "/settings/email",
  SETTINGS_SMTP: "/settings/smtp",
  SETTINGS_BILLING: "/settings/billing",
  SETTINGS_BRANDING: "/settings/branding",
  SETTINGS_SSO: "/settings/sso",
  SETTINGS_AUDIT: "/settings/audit",
  SETTINGS_URL: "/settings/url",
  SETTINGS_WHATSAPP: "/settings/whatsapp",
  SETTINGS_INTEGRATIONS_WHATSAPP: "/settings/integrations/whatsapp",
  WHATSAPP: "/whatsapp",
  WHATSAPP_TAB: (tab: string) => `/whatsapp/${encodeURIComponent(tab)}` as const,
  WHATSAPP_TEMPLATE_NEW: "/whatsapp/templates/new",
  WHATSAPP_TEMPLATE_EDIT: (id: string) =>
    `/whatsapp/templates/${encodeURIComponent(id)}/edit` as const,
} as const;

/**
 * Unified application route dictionary.
 */
export const ROUTES = {
  MARKETING: {
    BLOG_CATEGORY: (slug: string) => `/blog/category/${encodeURIComponent(slug)}`,
    BLOG_TAG: (slug: string) => `/blog/tag/${encodeURIComponent(slug)}`,
    BLOG_AUTHOR: (slug: string) => `/blog/author/${encodeURIComponent(slug)}`,
    HOME: "/",
    SITEMAP: "/sitemap.xml",
    BLOG: "/blog",
    BLOG_POST: (slug: string) => `/blog/${encodeURIComponent(slug)}`,
  },
  AUTH: AUTH_ROUTES,
  PLATFORM: PLATFORM_ROUTES,
  TENANT_PATHS,

  /**
   * Builds an explicit path-mode or custom route scoped to a tenant slug.
   */
  tenant: (tenantSlug?: string) => {
    const base = tenantSlug ? `/w/${encodeURIComponent(tenantSlug)}` : "";
    return {
      LOGIN: `${base}${AUTH_ROUTES.LOGIN}` as const,
      REGISTER: `${base}${AUTH_ROUTES.REGISTER}` as const,
      FORGOT_PASSWORD: `${base}${AUTH_ROUTES.FORGOT_PASSWORD}` as const,
      DASHBOARD: `${base}${TENANT_PATHS.DASHBOARD}` as const,
      TASKS: `${base}${TENANT_PATHS.TASKS}` as const,
      CALENDAR: `${base}${TENANT_PATHS.CALENDAR}` as const,
      LEADS: `${base}${TENANT_PATHS.LEADS}` as const,
      LEAD_NEW: `${base}${TENANT_PATHS.LEAD_NEW}` as const,
      LEAD_EDIT: (id: string) => `${base}${TENANT_PATHS.LEAD_EDIT(id)}` as const,
      FILES: `${base}${TENANT_PATHS.FILES}` as const,
      CHAT: `${base}${TENANT_PATHS.CHAT}` as const,
      ROLES: `${base}${TENANT_PATHS.ROLES}` as const,
      GROUPS: `${base}${TENANT_PATHS.GROUPS}` as const,
      TEAM: `${base}${TENANT_PATHS.TEAM}` as const,
      BILLING: `${base}${TENANT_PATHS.BILLING}` as const,
      BRANDING: `${base}${TENANT_PATHS.BRANDING}` as const,
      AUDIT_LOGS: `${base}${TENANT_PATHS.AUDIT_LOGS}` as const,
      POLICIES: `${base}${TENANT_PATHS.POLICIES}` as const,
      EMAIL_TEMPLATES: `${base}${TENANT_PATHS.EMAIL_TEMPLATES}` as const,
      SETTINGS: {
        ROOT: `${base}${TENANT_PATHS.SETTINGS}` as const,
        PROFILE: `${base}${TENANT_PATHS.SETTINGS_PROFILE}` as const,
        NOTIFICATIONS: `${base}${TENANT_PATHS.SETTINGS_NOTIFICATIONS}` as const,
        WORKSPACE: `${base}${TENANT_PATHS.SETTINGS_WORKSPACE}` as const,
        SECURITY: `${base}${TENANT_PATHS.SETTINGS_SECURITY}` as const,
        ACCESS: `${base}${TENANT_PATHS.SETTINGS_ACCESS}` as const,
        BILLING: `${base}${TENANT_PATHS.SETTINGS_BILLING}` as const,
        BRANDING: `${base}${TENANT_PATHS.SETTINGS_BRANDING}` as const,
        SSO: `${base}${TENANT_PATHS.SETTINGS_SSO}` as const,
        AUDIT: `${base}${TENANT_PATHS.SETTINGS_AUDIT}` as const,
        URL: `${base}${TENANT_PATHS.SETTINGS_URL}` as const,
      },
    };
  },
} as const;
