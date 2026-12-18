"use client";

import { useMemo, useState, type ComponentType, type SVGProps } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3Icon,
  Building2Icon,
  CalendarDaysIcon,
  ChevronDownIcon,
  CircleIcon,
  FileLockIcon,
  FolderIcon,
  FolderTreeIcon,
  KeyRoundIcon,
  LayoutDashboardIcon,
  LifeBuoyIcon,
  ListChecksIcon,
  MailIcon,
  MessageCircleIcon,
  MessageSquareIcon,
  NetworkIcon,
  PaletteIcon,
  ScrollTextIcon,
  SettingsIcon,
  ShieldCheckIcon,
  TargetIcon,
  UsersIcon,
  UsersRoundIcon,
  type LucideIcon,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import {
  navSections as defaultNavSections,
  type NavIcon,
  type NavItem,
  type NavSection,
} from "@/config/site";
import { useSidebar } from "@/lib/context/sidebar-context";
import { useTranslation } from "@/lib/i18n";
import { useTenantHref } from "@/lib/tenancy/use-tenant-href";
import { cn } from "@/lib/utils";

const ICONS: Record<NavIcon, LucideIcon | ComponentType<SVGProps<SVGSVGElement>>> = {
  "layout-dashboard": LayoutDashboardIcon,
  "bar-chart": BarChart3Icon,
  users: UsersIcon,
  "shield-check": ShieldCheckIcon,
  palette: PaletteIcon,
  mail: MailIcon,
  folder: FolderIcon,
  "message-square": MessageSquareIcon,
  "scroll-text": ScrollTextIcon,
  settings: SettingsIcon,
  "life-buoy": LifeBuoyIcon,
  circle: CircleIcon,
  building: Building2Icon,
  "file-lock": FileLockIcon,
  "key-round": KeyRoundIcon,
  "message-circle": MessageCircleIcon,
  network: NetworkIcon,
  target: TargetIcon,
  "users-round": UsersRoundIcon,
  whatsapp: WhatsAppIcon,
  "list-checks": ListChecksIcon,
  "calendar-days": CalendarDaysIcon,
  "folder-tree": FolderTreeIcon,
};

function isPathActive(href: string | undefined, pathname: string): boolean {
  if (!href) return false;
  if (pathname === href) return true;
  const normalizedPathname = pathname.replace(/^\/w\/[^/]+/, "");
  if (normalizedPathname === href) return true;
  if (
    href !== "/" &&
    href !== "/dashboard" &&
    (pathname.startsWith(`${href}/`) || normalizedPathname.startsWith(`${href}/`))
  ) {
    return true;
  }
  return false;
}

function hasActiveDescendant(item: NavItem, pathname: string): boolean {
  if (isPathActive(item.href, pathname)) return true;
  if (item.items && item.items.length > 0) {
    return item.items.some((child) => hasActiveDescendant(child, pathname));
  }
  return false;
}

function checkPermission(item: NavItem, userPermissions?: string[]): boolean {
  if (!item.permission) return true;
  if (!userPermissions) return false;
  if (userPermissions.includes("*")) return true;
  if (Array.isArray(item.permission)) {
    return item.permission.some((p) => userPermissions.includes(p));
  }
  return userPermissions.includes(item.permission);
}

interface SidebarNavProps {
  modules?: import("@/config/optional-modules").WorkspaceModuleAvailability;
  orientation?: "vertical" | "horizontal";
  /** Icon-only mode. Labels stay in the DOM (sr-only) so the links remain accessible. */
  collapsed?: boolean;
  onNavigate?: () => void;
  sections?: NavSection[];
  permissions?: string[];
}

/** Renders the sidebar nav component. */
export function SidebarNav({
  orientation = "vertical",
  collapsed: collapsedProp,
  onNavigate,
  sections = defaultNavSections,
  permissions,
  modules,
}: SidebarNavProps) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const sidebar = useSidebar();
  const collapsed = collapsedProp ?? sidebar?.collapsed ?? false;
  const tenantHref = useTenantHref();
  const handleNavigate = onNavigate ?? (sidebar?.isMobile ? sidebar.toggle : undefined);
  // Track user manual toggle overrides without needing an effect
  const [toggledItems, setToggledItems] = useState<Record<string, boolean>>({});

  const translateNavTitle = (title?: string) => {
    if (!title) return "";
    switch (title) {
      case "Overview":
        return t("dashboard.overview");
      case "Dashboard":
        return t("nav.dashboard");
      case "Analytics & Reports":
        return t("nav.analytics");
      case "Workspace":
        return t("nav.workspaces");
      case "Team & Access":
        return t("nav.team");
      case "Members":
        return t("nav.members");
      case "User Groups":
        return t("nav.groups");
      case "Roles & Permissions":
        return t("nav.roles");
      case "Access Policies":
        return t("nav.policies");
      case "Team Chat":
        return t("nav.chat");
      case "Files":
        return t("nav.files");
      case "Email Templates":
        return t("nav.emailTemplates");
      case "WhatsApp Business":
        return t("nav.whatsapp");
      case "Settings":
        return t("nav.settings");
      case "Billing & Plans":
        return t("nav.billing");
      case "Audit Logs":
        return t("nav.auditLogs");
      case "Help & Support":
        return t("nav.help");
      case "Departments & Shifts":
        return t("nav.departments");
      case "Org Hierarchy":
        return t("nav.hierarchy");
      case "CRM Leads":
        return t("nav.leads");
      case "Administration":
        return t("nav.administration");
      case "Platform Portal":
        return t("nav.platform");
      case "Tasks":
        return t("nav.tasks");
      case "Calendar":
        return t("nav.calendar");
      default:
        return title;
    }
  };

  const filteredSections = useMemo(() => {
    const canShow = (item: NavItem) =>
      (!item.module || modules?.[item.module] === true) && checkPermission(item, permissions);
    return sections
      .map((section) => {
        const items = (section?.items ?? [])
          .map((item) => {
            if (!canShow(item)) return null;
            if (item?.items && item.items.length > 0) {
              const childItems = item.items.filter(canShow);
              if (childItems.length === 0) return null;
              return { ...item, items: childItems };
            }
            return item;
          })
          .filter((item): item is NavItem => item !== null);

        if (items.length === 0) return null;
        return { ...section, items };
      })
      .filter((section): section is NavSection => section !== null);
  }, [sections, permissions, modules]);

  const toggleItem = (key: string, currentlyOpen: boolean) => {
    setToggledItems((prev) => ({
      ...prev,
      [key]: !currentlyOpen,
    }));
  };

  if (orientation === "horizontal") {
    // Flattened horizontal bar for top navigation if requested
    const flatItems = filteredSections?.flatMap((s) => s?.items ?? []) ?? [];
    return (
      <nav aria-label="Main" className="flex items-center gap-1 overflow-x-auto py-1">
        {flatItems.map((item) => {
          const Icon = item?.icon ? (ICONS[item.icon] ?? CircleIcon) : CircleIcon;
          const active = hasActiveDescendant(item, pathname);
          return (
            <Link
              key={item?.href ?? item?.title}
              href={item?.href ? tenantHref(item.href) : "#"}
              onClick={handleNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "hover:bg-sidebar-accent hover:text-sidebar-foreground flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-foreground font-semibold shadow-xs"
                  : "text-sidebar-foreground/70",
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span>{translateNavTitle(item?.title)}</span>
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Main" className="flex flex-col gap-4">
      {filteredSections?.map((section, sIdx) => {
        const hasSectionTitle = Boolean(section?.title);

        return (
          <div key={section?.title ?? `section-${sIdx}`} className="flex flex-col gap-1">
            {/* Section Heading or Divider */}
            {collapsed
              ? sIdx > 0 && <div className="border-sidebar-border/40 mx-1 my-1.5 border-t" />
              : hasSectionTitle && (
                  <div
                    className={cn(
                      "text-sidebar-foreground/50 px-3 text-xs font-semibold tracking-wider uppercase select-none",
                      sIdx === 0 ? "pt-1 pb-1" : "pt-3 pb-1",
                    )}
                  >
                    {translateNavTitle(section?.title)}
                  </div>
                )}

            {/* Section Items */}
            <div className="flex flex-col gap-1">
              {section?.items?.map((item, iIdx) => {
                const itemKey = `${sIdx}-${iIdx}-${item?.title ?? "item"}`;
                const hasChildren = Boolean(item?.items && item.items.length > 0);
                const isChildActive = hasActiveDescendant(item, pathname);
                const active = isPathActive(item?.href, pathname);
                const isOpen = toggledItems?.[itemKey] ?? (isChildActive || active);
                const Icon = item?.icon ? (ICONS[item.icon] ?? CircleIcon) : CircleIcon;

                // 1. COLLAPSED VIEW (Icon-only mode)
                if (collapsed) {
                  if (hasChildren) {
                    return (
                      <DropdownMenu key={itemKey}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                aria-label={translateNavTitle(item?.title)}
                                className={cn(
                                  "hover:bg-sidebar-accent hover:text-sidebar-foreground relative mx-auto flex size-9 cursor-pointer items-center justify-center rounded-md text-sm font-medium transition-all duration-150",
                                  isChildActive || active
                                    ? "bg-sidebar-accent text-sidebar-foreground font-semibold shadow-xs"
                                    : "text-sidebar-foreground/70",
                                )}
                              >
                                {(isChildActive || active) && (
                                  <span className="bg-primary absolute top-1.5 bottom-1.5 left-0 w-1 rounded-r-full" />
                                )}
                                <Icon className="size-4 shrink-0" />
                                <span className="sr-only">{translateNavTitle(item?.title)}</span>
                              </button>
                            </DropdownMenuTrigger>
                          </TooltipTrigger>
                          <TooltipContent side="right">
                            {translateNavTitle(item?.title)}
                          </TooltipContent>
                        </Tooltip>

                        <DropdownMenuContent
                          side="right"
                          sideOffset={12}
                          className="min-w-48 p-1.5 shadow-lg"
                        >
                          <DropdownMenuLabel className="text-muted-foreground px-2 py-1 text-xs font-semibold tracking-wider uppercase">
                            {translateNavTitle(item?.title)}
                          </DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          {item?.items?.map((subItem) => {
                            const subActive = isPathActive(subItem?.href, pathname);
                            const SubIcon = subItem?.icon ? ICONS[subItem.icon] : null;

                            return (
                              <DropdownMenuItem key={subItem?.href ?? subItem?.title} asChild>
                                <Link
                                  href={subItem?.href ? tenantHref(subItem.href) : "#"}
                                  onClick={handleNavigate}
                                  className={cn(
                                    "flex cursor-pointer items-center gap-2.5 rounded-sm px-2 py-1.5 text-xs font-medium",
                                    subActive
                                      ? "bg-accent text-accent-foreground font-semibold"
                                      : "text-muted-foreground hover:text-foreground",
                                  )}
                                >
                                  {SubIcon ? (
                                    <SubIcon className="size-3.5 shrink-0" />
                                  ) : (
                                    <span
                                      className={cn(
                                        "size-1.5 shrink-0 rounded-full",
                                        subActive ? "bg-primary" : "bg-muted-foreground/40",
                                      )}
                                    />
                                  )}
                                  <span className="flex-1 truncate">
                                    {translateNavTitle(subItem?.title)}
                                  </span>
                                  {subItem?.badge != null && (
                                    <span className="bg-muted text-muted-foreground ml-auto rounded-full px-1.5 py-0.5 text-xs font-semibold">
                                      {subItem.badge}
                                    </span>
                                  )}
                                </Link>
                              </DropdownMenuItem>
                            );
                          })}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    );
                  }

                  // Collapsed single link
                  return (
                    <Tooltip key={itemKey}>
                      <TooltipTrigger asChild>
                        <Link
                          href={item?.href ? tenantHref(item.href) : "#"}
                          onClick={handleNavigate}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "hover:bg-sidebar-accent hover:text-sidebar-foreground relative mx-auto flex size-9 items-center justify-center rounded-md text-sm font-medium transition-all duration-150",
                            active
                              ? "bg-sidebar-accent text-sidebar-foreground font-semibold shadow-xs"
                              : "text-sidebar-foreground/70",
                            item?.disabled && "pointer-events-none opacity-50",
                          )}
                        >
                          {active && (
                            <span className="bg-primary absolute top-1.5 bottom-1.5 left-0 w-1 rounded-r-full" />
                          )}
                          <Icon className="size-4 shrink-0" />
                          <span className="sr-only">{translateNavTitle(item?.title)}</span>
                        </Link>
                      </TooltipTrigger>
                      <TooltipContent side="right">
                        <div className="flex items-center gap-2">
                          <span>{translateNavTitle(item?.title)}</span>
                          {item?.badge != null && (
                            <span className="bg-muted text-muted-foreground rounded-full px-1.5 py-0.5 text-xs font-semibold">
                              {item.badge}
                            </span>
                          )}
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  );
                }

                // 2. EXPANDED VIEW (Standard sidebar mode)
                if (hasChildren) {
                  return (
                    <div key={itemKey} className="flex flex-col">
                      <button
                        type="button"
                        onClick={() => toggleItem(itemKey, isOpen)}
                        aria-expanded={isOpen}
                        className={cn(
                          "group hover:bg-sidebar-accent hover:text-sidebar-foreground relative flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-left text-sm font-medium transition-all duration-150 select-none",
                          isChildActive || active
                            ? "text-sidebar-foreground font-semibold"
                            : "text-sidebar-foreground/70",
                        )}
                      >
                        <Icon className="group-hover:text-sidebar-foreground size-4 shrink-0 transition-colors" />
                        <span className="flex-1 truncate">{translateNavTitle(item?.title)}</span>
                        {item?.badge != null && (
                          <span className="bg-sidebar-accent text-sidebar-foreground/80 mr-1 rounded-full px-2 py-0.5 text-xs font-semibold">
                            {item.badge}
                          </span>
                        )}
                        <ChevronDownIcon
                          className={cn(
                            "text-sidebar-foreground/50 size-3.5 shrink-0 transition-transform duration-200",
                            isOpen ? "rotate-0" : "-rotate-90",
                          )}
                        />
                      </button>

                      {isOpen && (
                        <div className="border-sidebar-border/60 mt-1 mb-1 ml-5 flex flex-col gap-0.5 border-l pl-2.5">
                          {item?.items?.map((subItem) => {
                            const subActive = isPathActive(subItem?.href, pathname);
                            const SubIcon = subItem?.icon ? ICONS[subItem.icon] : null;

                            return (
                              <Link
                                key={subItem?.href ?? subItem?.title}
                                href={subItem?.href ? tenantHref(subItem.href) : "#"}
                                onClick={handleNavigate}
                                aria-current={subActive ? "page" : undefined}
                                className={cn(
                                  "group hover:bg-sidebar-accent hover:text-sidebar-foreground relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-all duration-150",
                                  subActive
                                    ? "bg-sidebar-accent text-sidebar-foreground font-semibold shadow-xs"
                                    : "text-sidebar-foreground/70",
                                  subItem?.disabled && "pointer-events-none opacity-50",
                                )}
                              >
                                {subActive && (
                                  <span className="bg-primary absolute top-1 bottom-1 -left-[11px] w-0.5 rounded-r-full" />
                                )}
                                {SubIcon ? (
                                  <SubIcon className="size-3.5 shrink-0" />
                                ) : (
                                  <span
                                    className={cn(
                                      "size-1.5 shrink-0 rounded-full transition-colors",
                                      subActive
                                        ? "bg-primary"
                                        : "bg-sidebar-foreground/40 group-hover:bg-sidebar-foreground/70",
                                    )}
                                  />
                                )}
                                <span className="flex-1 truncate">
                                  {translateNavTitle(subItem?.title)}
                                </span>
                                {subItem?.badge != null && (
                                  <span className="bg-sidebar-accent text-sidebar-foreground/80 ml-auto rounded-full px-1.5 py-0.5 text-xs font-semibold">
                                    {subItem.badge}
                                  </span>
                                )}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                // Expanded single link
                return (
                  <Link
                    key={itemKey}
                    href={item?.href ? tenantHref(item.href) : "#"}
                    onClick={handleNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group hover:bg-sidebar-accent hover:text-sidebar-foreground relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all duration-150",
                      active
                        ? "bg-sidebar-accent text-sidebar-foreground font-semibold shadow-xs"
                        : "text-sidebar-foreground/70",
                      item?.disabled && "pointer-events-none opacity-50",
                    )}
                  >
                    {active && (
                      <span className="bg-primary absolute top-1.5 bottom-1.5 left-0 w-1 rounded-r-full" />
                    )}
                    <Icon className="group-hover:text-sidebar-foreground size-4 shrink-0 transition-colors" />
                    <span className="flex-1 truncate">{translateNavTitle(item?.title)}</span>
                    {item?.badge != null && (
                      <span className="bg-sidebar-accent text-sidebar-foreground/80 ml-auto rounded-full px-2 py-0.5 text-xs font-semibold">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
