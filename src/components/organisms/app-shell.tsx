"use client";

import { type ReactNode } from "react";

import { Breadcrumbs } from "@/components/molecules/breadcrumbs";
import { GlobalSearch, type SearchItem } from "@/components/molecules/global-search";
import { OfflineBanner } from "@/components/molecules/offline-banner";
import { ThemeToggle } from "@/components/molecules/theme-toggle";
import { LanguageSwitcher } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { AppSidebar } from "./app-sidebar";
import { MobileSidebar } from "./mobile-sidebar";

interface AppShellProps {
  children: ReactNode;
  surface?: "tenant" | "platform";
  containerWidth?: "default" | "wide";
  searchScope?: string;
  platformSearchItems?: readonly SearchItem[];
  breadcrumbLinks?: readonly string[];
  sidebarHeaderSlot?: ReactNode;
  /** Slot for the user avatar dropdown menu in the navbar */
  userMenu: ReactNode;
  /** Slot for the user profile footer in the sidebar */
  userProfile?: ReactNode;
  /** Slot for organization / tenant switcher dropdown */
  tenantSwitcher?: ReactNode;
  /** Slot for dynamic tenant company logo / name */
  tenantBrand?: ReactNode;
  /** Slot for real-time notification bell dropdown */
  notifications?: ReactNode;
  /** Optional slot for status indicator (e.g. Socket.IO connection status) */
  headerSlot?: ReactNode;
  /** Optional top banner (e.g. Impersonation banner) */
  topBanner?: ReactNode;
  /** Custom navigation slot for desktop sidebar (e.g. Tenant-aware navigation) */
  navigationSlot?: ReactNode;
  /** Custom navigation slot for mobile drawer */
  mobileNavigationSlot?: ReactNode;
}

/**
 * Authenticated layout: collapsible sidebar on desktop, sliding drawer on mobile.
 * Decoupled from feature implementations via slots.
 */
export function AppShell({
  children,
  surface = "tenant",
  containerWidth = "default",
  searchScope,
  platformSearchItems,
  breadcrumbLinks,
  sidebarHeaderSlot,
  userMenu,
  userProfile,
  tenantSwitcher,
  tenantBrand,
  notifications,
  headerSlot,
  topBanner,
  navigationSlot,
  mobileNavigationSlot,
}: AppShellProps) {
  return (
    <div
      className={cn("bg-background flex min-h-dvh", surface === "platform" && "platform-surface")}
    >
      {/* Desktop Collapsible Sidebar */}
      <AppSidebar
        tenantSwitcher={tenantSwitcher}
        headerSlot={sidebarHeaderSlot}
        userProfile={userProfile}
        navigationSlot={navigationSlot}
      />

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {topBanner}
        <OfflineBanner />

        {/* Global Navbar / Header */}
        <header
          className={cn(
            "bg-background/80 sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b px-4 backdrop-blur-md sm:gap-3",
            surface === "platform" && "border-t-primary border-t-2",
          )}
        >
          {/* Left section: Mobile hamburger + Breadcrumbs */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <MobileSidebar
              tenantBrand={sidebarHeaderSlot ?? tenantBrand}
              tenantSwitcher={tenantSwitcher}
              userProfile={userProfile}
              navigationSlot={mobileNavigationSlot ?? navigationSlot}
            />

            <Breadcrumbs allowedLinks={breadcrumbLinks} />
            {surface === "platform" && (
              <span className="text-primary truncate text-xs font-semibold sm:hidden">
                Platform
              </span>
            )}
          </div>

          {/* Right section: Global Search + Status + Notifications + Language Switcher + Theme + User Menu */}
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
            {surface === "tenant" || platformSearchItems?.length ? (
              <GlobalSearch
                surface={surface}
                scope={searchScope}
                platformItems={platformSearchItems}
              />
            ) : null}
            {headerSlot ? (
              <div
                className={cn("hidden shrink-0", surface === "platform" ? "lg:block" : "sm:block")}
              >
                {headerSlot}
              </div>
            ) : null}
            {notifications}
            <LanguageSwitcher />
            <ThemeToggle />
            {userMenu}
          </div>
        </header>

        {/* Page Content */}
        <main
          id="main"
          className={cn(
            "mx-auto w-full min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8",
            containerWidth === "wide" ? "max-w-none" : "max-w-7xl",
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
