import { z } from "zod";

export const tenantPlanSchema = z.enum(["FREE", "PRO", "ENTERPRISE"]);
export type TenantPlan = z.infer<typeof tenantPlanSchema>;

export const tenantSchema = z.object({
  id: z.string(),
  name: z.string().min(1, "Tenant name is required"),
  slug: z.string().min(1),
  canonicalBase: z.string().url().optional(),
  plan: tenantPlanSchema.default("PRO"),
  logoUrl: z.string().nullable().optional(),
  legalName: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  timezone: z.string().optional(),
  locale: z.string().optional(),
  currency: z.string().optional(),
  supportEmail: z.string().nullable().optional(),
  createdAt: z.string(),
});
export type Tenant = z.infer<typeof tenantSchema>;

export const hexColorRegex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export const tenantFontFamilySchema = z.enum([
  "Inter",
  "Plus Jakarta Sans",
  "Geist",
  "Poppins",
  "Outfit",
  "Roboto",
]);
export type TenantFontFamily = z.infer<typeof tenantFontFamilySchema>;

export const tenantSidebarThemeSchema = z.enum(["DARK", "LIGHT", "BRAND"]);
export type TenantSidebarTheme = z.infer<typeof tenantSidebarThemeSchema>;

export const customDomainStatusSchema = z.enum(["PENDING", "VERIFIED", "ACTIVE", "FAILED"]);
export type CustomDomainStatus = z.infer<typeof customDomainStatusSchema>;

export const tenantUrlStyleSchema = z.enum(["path", "subdomain", "customDomain"]);
export type TenantUrlStyle = z.infer<typeof tenantUrlStyleSchema>;

export const tenantUrlAccessSchema = z.object({
  path: z.literal(true),
  subdomain: z.boolean(),
  customDomain: z.boolean(),
});
export type TenantUrlAccess = z.infer<typeof tenantUrlAccessSchema>;

export const tenantUrlSettingsSchema = z.object({
  urlStyle: tenantUrlStyleSchema,
  effective: tenantUrlStyleSchema,
  allowed: tenantUrlAccessSchema,
  canonicalBase: z.string(),
  reason: z.enum(["PLAN", "UNVERIFIED", "SUSPENDED", "ENV_DISABLED"]).optional(),
  customDomain: z.string().nullable().optional(),
  status: customDomainStatusSchema.nullable().optional(),
  verifiedAt: z.string().nullable().optional(),
  instructions: z.object({
    txtRecord: z.string().nullable().optional(),
    cnameTarget: z.string().optional(),
  }),
  urls: z.object({
    path: z.string(),
    subdomain: z.string().optional(),
    customDomain: z.string().optional(),
  }),
});
export type TenantUrlSettings = z.infer<typeof tenantUrlSettingsSchema>;

export const updateTenantUrlSettingsSchema = z.object({
  urlStyle: tenantUrlStyleSchema.optional(),
  customDomain: z.string().trim().nullable().optional().or(z.literal("")),
});
export type UpdateTenantUrlSettingsInput = z.infer<typeof updateTenantUrlSettingsSchema>;

export const tenantBrandingSchema = z.object({
  tenantId: z.string().optional(),
  companyName: z.string().min(1).default("Acme Corporation"),
  logoUrl: z.string().nullable().optional(),
  logoDarkUrl: z.string().nullable().optional(),
  faviconUrl: z.string().nullable().optional(),
  primaryColor: z.string().regex(hexColorRegex, "Invalid hex color").default("#0ea5e9"),
  accentColor: z.string().regex(hexColorRegex, "Invalid hex color").default("#38bdf8"),
  secondaryColor: z.string().regex(hexColorRegex, "Invalid hex color").nullable().optional(),
  primaryDarkColor: z.string().regex(hexColorRegex, "Invalid hex color").nullable().optional(),
  accentDarkColor: z.string().regex(hexColorRegex, "Invalid hex color").nullable().optional(),
  secondaryDarkColor: z.string().regex(hexColorRegex, "Invalid hex color").nullable().optional(),
  fontFamily: tenantFontFamilySchema.default("Inter"),
  sidebarTheme: tenantSidebarThemeSchema.default("DARK"),
  borderRadius: z.string().optional(),
  authHeadline: z.string().max(150).nullable().optional(),
  authSubtitle: z.string().max(300).nullable().optional(),
  authCoverUrl: z.string().nullable().optional(),
  authLayout: z.enum(["SPLIT", "CARD"]).nullable().optional(),
  hideWatermark: z.boolean().optional(),
  customDomain: z.string().nullable().optional(),
  customDomainStatus: customDomainStatusSchema.nullable().optional(),
  customDomainVerifiedAt: z.string().nullable().optional(),
  customDomainTlsStatus: z.string().nullable().optional(),
  supportEmail: z.string().email().optional().or(z.literal("")),
});
export type TenantBranding = z.infer<typeof tenantBrandingSchema>;

export const updateTenantBrandingSchema = tenantBrandingSchema
  .extend({
    companyName: tenantBrandingSchema.shape.companyName.removeDefault(),
    primaryColor: tenantBrandingSchema.shape.primaryColor.removeDefault(),
    accentColor: tenantBrandingSchema.shape.accentColor.removeDefault(),
    fontFamily: tenantBrandingSchema.shape.fontFamily.removeDefault(),
    sidebarTheme: tenantBrandingSchema.shape.sidebarTheme.removeDefault(),
  })
  .partial();
export type UpdateTenantBrandingInput = z.infer<typeof updateTenantBrandingSchema>;

export const createTenantSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  slug: z
    .string()
    .min(2, "Slug must be at least 2 characters")
    .regex(/^[a-z0-9-]+$/, "Slug must only contain lowercase letters, numbers, and dashes"),
  plan: tenantPlanSchema.default("PRO"),
});
export type CreateTenantInput = z.infer<typeof createTenantSchema>;

export const updateTenantSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  slug: z.string().trim().min(3).max(63).optional(),
  plan: tenantPlanSchema.optional(),
  allowSupportAccess: z.boolean().optional(),
});
export type UpdateTenantInput = z.infer<typeof updateTenantSchema>;

export const changeSlugSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3, "Slug must be at least 3 characters")
    .max(63, "Slug cannot exceed 63 characters")
    .regex(
      /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/,
      "Slug must follow DNS label rules (lowercase alphanumeric and hyphens, cannot start or end with hyphen)",
    ),
});
export type ChangeSlugInput = z.infer<typeof changeSlugSchema>;

export const tenantModuleSchema = z.object({
  id: z.string(),
  key: z.string(),
  name: z.string(),
  description: z.string().optional().nullable(),
  isEnabled: z.boolean().default(true),
});
export type TenantModule = z.infer<typeof tenantModuleSchema>;

export const tenantMemberSchema = z.object({
  id: z.string(),
  userId: z.string(),
  tenantId: z.string().optional(),
  name: z.string(),
  email: z.string(),
  status: z.enum(["ACTIVE", "INVITED", "SUSPENDED", "REMOVED"]).default("ACTIVE"),
  role: z.string().default("MEMBER"),
  roles: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        description: z.string().nullable().optional(),
        validFrom: z.string().nullable().optional(),
        validTo: z.string().nullable().optional(),
        grantedByMemberId: z.string().nullable().optional(),
        createdAt: z.string().optional(),
      }),
    )
    .optional(),
  memberCode: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  jobTitle: z.string().nullable().optional(),
  department: z.string().nullable().optional(),
  primaryDepartmentId: z.string().nullable().optional(),
  primaryDepartmentName: z.string().nullable().optional(),
  shiftId: z.string().nullable().optional(),
  shiftName: z.string().nullable().optional(),
  managerMemberId: z.string().nullable().optional(),
  managerMemberName: z.string().nullable().optional(),
  canUpdate: z.boolean().optional(),
  canDelete: z.boolean().optional(),
  canAssignRole: z.boolean().optional(),
  location: z.string().nullable().optional(),
  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACTOR", "INTERN"]).nullable().optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  workEmail: z.string().nullable().optional(),
  avatarUrl: z.string().nullable().optional(),
  offboardedAt: z.string().nullable().optional(),
  offboardedByMemberId: z.string().nullable().optional(),
  reassignedToMemberId: z.string().nullable().optional(),
  invitedAt: z.string().nullable().optional(),
  lastLoginAt: z.string().nullable().optional(),
  joinedAt: z.string().optional(),
  deletedAt: z.string().nullable().optional(),
});
export type TenantMember = z.infer<typeof tenantMemberSchema>;

export const offboardMemberSchema = z.object({
  reassignToMemberId: z.string().uuid().optional().nullable(),
  reason: z.string().trim().max(500).optional(),
});
export type OffboardMemberInput = z.infer<typeof offboardMemberSchema>;

export const addMemberSchema = z.object({
  email: z.string().email("Please enter a valid email"),
  role: z.string().min(1, "Role is required").default("MEMBER"),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phone: z.string().optional(),
  memberCode: z.string().optional(),
  jobTitle: z.string().optional(),
  department: z.string().optional(),
  primaryDepartmentId: z.string().uuid().nullable().optional(),
  shiftId: z.string().uuid().nullable().optional(),
  message: z.string().optional(),
  groupIds: z.array(z.string()).optional(),
  expiresInHours: z.number().int().min(1).max(720).optional(),
});
export type AddMemberInput = z.infer<typeof addMemberSchema>;

export const updateMemberRoleSchema = z.object({
  role: z.string().min(1, "Role is required"),
  validFrom: z.string().datetime().nullable().optional(),
  validTo: z.string().datetime().nullable().optional(),
});
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;

export const tenantEmailConfigSchema = z.object({
  host: z.string().min(1, "SMTP Host is required"),
  port: z.number().int().min(1).max(65535).default(587),
  secure: z.boolean().default(false),
  user: z.string().min(1, "SMTP Username is required"),
  password: z.string().optional(),
  passwordConfigured: z.boolean().optional(),
  fromEmail: z.string().email("Valid from email is required"),
  fromName: z.string().optional(),
  replyTo: z.string().email().optional().or(z.literal("")),
  isEnabled: z.boolean().default(true),
});
export type TenantEmailConfig = z.infer<typeof tenantEmailConfigSchema>;

export const testEmailSchema = z.object({
  targetEmail: z.string().email("Valid recipient email is required"),
  host: z.string().optional(),
  port: z.number().int().optional(),
  secure: z.boolean().optional(),
  user: z.string().optional(),
  password: z.string().optional(),
  fromEmail: z.string().optional(),
  fromName: z.string().optional(),
});
export type TestEmailInput = z.infer<typeof testEmailSchema>;

export const auditLogSchema = z.object({
  id: z.string(),
  actor: z.string().optional().nullable(),
  action: z.string(),
  ip: z.string().optional().nullable(),
  resource: z.string().optional().nullable(),
  details: z.unknown().optional(),
  createdAt: z.string(),
  status: z.enum(["SUCCESS", "WARNING", "FAILED"]).default("SUCCESS"),
});
export type AuditLogEntry = z.infer<typeof auditLogSchema>;

export const searchAuditLogsSchema = z.object({
  search: z.string().optional(),
  action: z.string().optional(),
  actions: z.array(z.string()).optional(),
  status: z.enum(["SUCCESS", "WARNING", "FAILED", "ALL"]).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.number().int().min(1).optional(),
  limit: z.number().int().min(1).max(100).optional(),
});
export type SearchAuditLogsInput = z.infer<typeof searchAuditLogsSchema>;

export interface TenantContext {
  businessModules?: import("@/config/optional-modules").WorkspaceModuleAvailability;
  tenant: {
    id: string;
    name: string;
    slug: string;
    status: string;
    plan: string;
    allowSupportAccess?: boolean;
    databaseMode?: string;
    urlStyle?: string;
    urlAccess?: TenantUrlAccess;
    urlMode?: TenantUrlStyle;
    effectiveUrl?: string;
  };
  branding?: TenantBranding | null;
  membership?: {
    id: string;
    status: string;
    roles: string[];
  };
  permissions: string[];
}

export const tenantSettingsSchema = z.object({
  id: z.string().optional(),
  tenantId: z.string(),
  timezone: z.string().default("UTC"),
  locale: z.string().default("en-US"),
  currency: z.string().default("USD"),
  dateFormat: z.string().default("YYYY-MM-DD"),
  timeFormat: z.enum(["12h", "24h"]).default("24h"),
  weekStartsOn: z.enum(["sunday", "monday"]).default("monday"),
  fiscalYearStartMonth: z.number().int().min(1).max(12).default(1),
  country: z.string().default("US"),
  industry: z.string().nullable().optional(),
  companySize: z.string().nullable().optional(),
  legalName: z.string().nullable().optional(),
  taxId: z.string().nullable().optional(),
  billingAddressId: z.string().nullable().optional(),
  supportEmail: z.string().nullable().optional(),
  websiteUrl: z.string().nullable().optional(),
  termsUrl: z.string().nullable().optional(),
  privacyUrl: z.string().nullable().optional(),
  defaultMemberRoleId: z.string().nullable().optional(),
  allowedEmailDomains: z.array(z.string()).default([]),
  autoJoinDomains: z.boolean().default(false),
  memberLimitNotified: z.boolean().default(false),
});
export type TenantSettings = z.infer<typeof tenantSettingsSchema>;

export const tenantSecurityPolicySchema = z.object({
  id: z.string().optional(),
  tenantId: z.string(),
  requireMfa: z.enum(["ALL", "ADMINS", "NONE"]).default("NONE"),
  passwordMinLength: z.number().int().min(8).default(8),
  passwordMaxAgeDays: z.number().int().nullable().optional(),
  sessionIdleMinutes: z.number().int().min(5).default(60),
  sessionMaxHours: z.number().int().min(1).default(24),
  ipAllowlist: z.array(z.string()).default([]),
  allowedAuthMethods: z
    .array(z.enum(["PASSWORD", "MAGIC", "SSO"]))
    .default(["PASSWORD", "MAGIC", "SSO"]),
  enforceSso: z.boolean().default(false),
  allowSupportAccess: z.boolean().default(true),
  inviteExpiryDays: z.number().int().min(1).default(7),
  allowPersonalEmails: z.boolean().default(true),
});
export type TenantSecurityPolicy = z.infer<typeof tenantSecurityPolicySchema>;
