"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BellIcon,
  Building2Icon,
  Code2Icon,
  CreditCardIcon,
  FileTextIcon,
  GlobeIcon,
  KeyRoundIcon,
  MailIcon,
  MessageSquareIcon,
  PaletteIcon,
  ShieldIcon,
  SparklesIcon,
  UserIcon,
} from "lucide-react";

import { WHATSAPP_SETTINGS_PERMISSIONS } from "@/config/permissions";
import { TENANT_PATHS } from "@/config/routes";
import {
  hasTenantPermission,
  TENANT_PERMISSIONS,
  useActiveTenant,
  useTenantContext,
} from "@/features/tenants";
import { useTranslation } from "@/lib/i18n";
import { useTenantHref } from "@/lib/tenancy/use-tenant-href";
import { cn } from "@/lib/utils";

/** Renders the settings nav component. */
export function SettingsNav() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const tenantHref = useTenantHref();
  const normalizedPathname = pathname?.replace?.(/^\/w\/[^/]+/, "") ?? "";
  const { activeTenant } = useActiveTenant();
  const { data: tenantContext } = useTenantContext(activeTenant?.id);
  const permissions = tenantContext?.permissions;

  const translateTabLabel = (label: string) => {
    switch (label) {
      case "Profile & Account":
        return t("nav.profile");
      case "Notifications & Push":
        return t("settings.notifications");
      case "Workspace":
        return t("settings.title");
      case "Branding & Theme":
        return t("settings.branding");
      case "Domains & URLs":
        return t("settings.domain");
      case "SSO & SCIM":
        return t("settings.sso");
      case "Plans & Billing":
        return t("settings.billing");
      case "Email (SMTP)":
        return t("settings.email");
      case "WhatsApp Business":
        return t("settings.whatsapp");
      case "Security & Sessions":
        return t("settings.security");
      case "Audit Logs":
        return t("nav.auditLogs");
      case "Access & Simulator":
        return t("settings.access");
      case "Developers & API":
        return t("settings.developer");
      default:
        return label;
    }
  };

  const allTabs = [
    {
      href: "/settings/profile",
      label: "Profile & Account",
      icon: UserIcon,
      active: normalizedPathname === "/settings" || normalizedPathname === "/settings/profile",
      visible: true,
    },
    {
      href: "/settings/notifications",
      label: "Notifications & Push",
      icon: BellIcon,
      active: normalizedPathname === "/settings/notifications",
      visible: true,
    },
    {
      href: "/settings/workspace",
      label: "Workspace",
      icon: Building2Icon,
      active: normalizedPathname === "/settings/workspace",
      visible: hasTenantPermission(permissions, TENANT_PERMISSIONS.TENANTS_READ),
    },
    {
      href: "/settings/branding",
      label: "Branding & Theme",
      icon: PaletteIcon,
      active: normalizedPathname === "/settings/branding",
      visible: hasTenantPermission(permissions, TENANT_PERMISSIONS.TENANTS_UPDATE),
    },
    {
      href: "/settings/url",
      label: "Domains & URLs",
      icon: GlobeIcon,
      active: normalizedPathname === "/settings/url",
      visible: hasTenantPermission(permissions, TENANT_PERMISSIONS.TENANTS_UPDATE),
    },
    {
      href: "/settings/sso",
      label: "SSO & SCIM",
      icon: KeyRoundIcon,
      active: normalizedPathname === "/settings/sso",
      visible: hasTenantPermission(permissions, TENANT_PERMISSIONS.TENANTS_UPDATE),
    },
    {
      href: "/settings/billing",
      label: "Plans & Billing",
      icon: CreditCardIcon,
      active: normalizedPathname === "/settings/billing",
      visible: hasTenantPermission(permissions, TENANT_PERMISSIONS.TENANTS_UPDATE),
    },
    {
      href: "/settings/email",
      label: "Email (SMTP)",
      icon: MailIcon,
      active: normalizedPathname === "/settings/email" || normalizedPathname === "/settings/smtp",
      visible: hasTenantPermission(permissions, TENANT_PERMISSIONS.TENANTS_UPDATE),
    },
    {
      href: TENANT_PATHS.SETTINGS_INTEGRATIONS_WHATSAPP,
      label: "WhatsApp Business",
      icon: MessageSquareIcon,
      active:
        normalizedPathname === TENANT_PATHS.SETTINGS_INTEGRATIONS_WHATSAPP ||
        normalizedPathname === TENANT_PATHS.SETTINGS_WHATSAPP,
      visible: hasTenantPermission(permissions, WHATSAPP_SETTINGS_PERMISSIONS),
    },
    {
      href: "/settings/security",
      label: "Security & Sessions",
      icon: ShieldIcon,
      active: normalizedPathname === "/settings/security",
      visible: true,
    },
    {
      href: "/settings/audit",
      label: "Audit Logs",
      icon: FileTextIcon,
      active: normalizedPathname === "/settings/audit",
      visible: hasTenantPermission(permissions, TENANT_PERMISSIONS.AUDIT_READ),
    },
    {
      href: "/settings/access",
      label: "Access & Simulator",
      icon: SparklesIcon,
      active: normalizedPathname === "/settings/access",
      visible:
        hasTenantPermission(permissions, TENANT_PERMISSIONS.ROLES_READ) ||
        hasTenantPermission(permissions, TENANT_PERMISSIONS.ACCESS_READ),
    },
    {
      href: "/settings/developer",
      label: "Developers & API",
      icon: Code2Icon,
      active: normalizedPathname === "/settings/developer",
      visible:
        hasTenantPermission(permissions, TENANT_PERMISSIONS.API_KEYS_READ) ||
        hasTenantPermission(permissions, TENANT_PERMISSIONS.WEBHOOKS_READ),
    },
  ];

  const tabs = allTabs.filter((t) => t.visible);

  return (
    <nav aria-label="Settings navigation" className="overflow-x-auto pb-1">
      <div className="bg-muted/70 text-muted-foreground border-border/50 inline-flex h-10 w-fit items-center justify-center rounded-lg border p-1 shadow-2xs">
        {tabs?.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tenantHref(tab.href)}
              className={cn(
                "focus-visible:ring-ring inline-flex cursor-pointer items-center justify-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50",
                tab.active
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-background/50 hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" />
              <span>{translateTabLabel(tab.label)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
