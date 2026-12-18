"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BellIcon,
  Building2Icon,
  ChevronDownIcon,
  Code2Icon,
  CreditCardIcon,
  FileTextIcon,
  GlobeIcon,
  KeyRoundIcon,
  MailIcon,
  PaletteIcon,
  ShieldIcon,
  SparklesIcon,
  UserIcon,
} from "lucide-react";

import { Typography } from "@/components/ui/typography";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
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
      href: TENANT_PATHS.SETTINGS_PROFILE,
      label: "Profile & Account",
      section: "Personal",
      icon: UserIcon,
      active:
        normalizedPathname === TENANT_PATHS.SETTINGS ||
        normalizedPathname === TENANT_PATHS.SETTINGS_PROFILE,
      visible: true,
    },
    {
      href: TENANT_PATHS.SETTINGS_NOTIFICATIONS,
      label: "Notifications & Push",
      section: "Personal",
      icon: BellIcon,
      active: normalizedPathname === TENANT_PATHS.SETTINGS_NOTIFICATIONS,
      visible: true,
    },
    {
      href: TENANT_PATHS.SETTINGS_WORKSPACE,
      label: "Workspace",
      section: "Workspace & Brand",
      icon: Building2Icon,
      active: normalizedPathname === TENANT_PATHS.SETTINGS_WORKSPACE,
      visible: hasTenantPermission(permissions, TENANT_PERMISSIONS.TENANTS_UPDATE),
    },
    {
      href: TENANT_PATHS.SETTINGS_BRANDING,
      label: "Branding & Theme",
      section: "Workspace & Brand",
      icon: PaletteIcon,
      active: normalizedPathname === TENANT_PATHS.SETTINGS_BRANDING,
      visible: hasTenantPermission(permissions, TENANT_PERMISSIONS.TENANTS_UPDATE),
    },
    {
      href: TENANT_PATHS.SETTINGS_URL,
      label: "Domains & URLs",
      section: "Workspace & Brand",
      icon: GlobeIcon,
      active: normalizedPathname === TENANT_PATHS.SETTINGS_URL,
      visible: hasTenantPermission(permissions, TENANT_PERMISSIONS.TENANTS_UPDATE),
    },
    {
      href: TENANT_PATHS.SETTINGS_SSO,
      label: "SSO & SCIM",
      section: "Security & Access",
      icon: KeyRoundIcon,
      active: normalizedPathname === TENANT_PATHS.SETTINGS_SSO,
      visible: hasTenantPermission(permissions, TENANT_PERMISSIONS.TENANTS_UPDATE),
    },
    {
      href: TENANT_PATHS.SETTINGS_BILLING,
      label: "Plans & Billing",
      section: "Integrations & Billing",
      icon: CreditCardIcon,
      active: normalizedPathname === TENANT_PATHS.SETTINGS_BILLING,
      visible: hasTenantPermission(permissions, TENANT_PERMISSIONS.BILLING_READ),
    },
    {
      href: TENANT_PATHS.SETTINGS_EMAIL,
      label: "Email (SMTP)",
      section: "Integrations & Billing",
      icon: MailIcon,
      active:
        normalizedPathname === TENANT_PATHS.SETTINGS_EMAIL ||
        normalizedPathname === TENANT_PATHS.SETTINGS_SMTP,
      visible: hasTenantPermission(permissions, TENANT_PERMISSIONS.TENANTS_UPDATE),
    },
    {
      href: TENANT_PATHS.SETTINGS_INTEGRATIONS_WHATSAPP,
      label: "WhatsApp Business",
      section: "Integrations & Billing",
      icon: WhatsAppIcon,
      active:
        normalizedPathname === TENANT_PATHS.SETTINGS_INTEGRATIONS_WHATSAPP ||
        normalizedPathname === TENANT_PATHS.SETTINGS_WHATSAPP,
      visible: hasTenantPermission(permissions, WHATSAPP_SETTINGS_PERMISSIONS),
    },
    {
      href: TENANT_PATHS.SETTINGS_SECURITY,
      label: "Security & Sessions",
      section: "Security & Access",
      icon: ShieldIcon,
      active: normalizedPathname === TENANT_PATHS.SETTINGS_SECURITY,
      visible:
        hasTenantPermission(permissions, TENANT_PERMISSIONS.TENANTS_UPDATE) ||
        hasTenantPermission(permissions, TENANT_PERMISSIONS.ROLES_READ),
    },
    {
      href: TENANT_PATHS.SETTINGS_AUDIT,
      label: "Audit Logs",
      section: "Security & Access",
      icon: FileTextIcon,
      active: normalizedPathname === TENANT_PATHS.SETTINGS_AUDIT,
      visible: hasTenantPermission(permissions, TENANT_PERMISSIONS.AUDIT_READ),
    },
    {
      href: TENANT_PATHS.SETTINGS_ACCESS,
      label: "Access & Simulator",
      section: "Security & Access",
      icon: SparklesIcon,
      active: normalizedPathname === TENANT_PATHS.SETTINGS_ACCESS,
      visible:
        hasTenantPermission(permissions, TENANT_PERMISSIONS.ROLES_READ) ||
        hasTenantPermission(permissions, TENANT_PERMISSIONS.ACCESS_READ),
    },
    {
      href: TENANT_PATHS.SETTINGS_DEVELOPER,
      label: "Developers & API",
      section: "Integrations & Billing",
      icon: Code2Icon,
      active: normalizedPathname === TENANT_PATHS.SETTINGS_DEVELOPER,
      visible:
        hasTenantPermission(permissions, TENANT_PERMISSIONS.API_KEYS_READ) ||
        hasTenantPermission(permissions, TENANT_PERMISSIONS.WEBHOOKS_READ),
    },
  ];

  const visibleTabs = allTabs.filter((tab) => tab.visible);
  const currentTab = visibleTabs.find((tab) => tab.active);
  const sections = ["Personal", "Workspace & Brand", "Security & Access", "Integrations & Billing"];

  const menu = sections.map((section) => {
    const items = visibleTabs.filter((tab) => tab.section === section);
    if (!items.length) return null;
    return (
      <div key={section} className="space-y-1" role="group" aria-label={section}>
        <Typography variant="help" weight="semibold" className="px-3">
          {section}
        </Typography>
        {items.map(({ href, icon: Icon, label, active }) => (
          <Link
            key={href}
            href={tenantHref(href)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "focus-visible:ring-ring hover:bg-muted flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-inset",
              active
                ? "bg-accent text-accent-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            <span>{translateTabLabel(label)}</span>
          </Link>
        ))}
      </div>
    );
  });

  return (
    <nav aria-label="Settings navigation" className="min-w-0 lg:sticky lg:top-20 lg:self-start">
      <div className="bg-card border-border/80 hidden space-y-4 rounded-2xl border p-3 shadow-xs lg:block">
        {menu}
      </div>
      <details
        key={pathname}
        className="group bg-card border-border/80 rounded-xl border shadow-xs lg:hidden"
      >
        <summary className="focus-visible:ring-ring flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-4 text-sm font-medium outline-none focus-visible:ring-2 [&::-webkit-details-marker]:hidden">
          {currentTab ? translateTabLabel(currentTab.label) : "Settings sections"}
          <ChevronDownIcon aria-hidden="true" className="size-4 shrink-0 group-open:rotate-180" />
        </summary>
        <div className="border-border/80 space-y-4 border-t p-3">{menu}</div>
      </details>
    </nav>
  );
}
