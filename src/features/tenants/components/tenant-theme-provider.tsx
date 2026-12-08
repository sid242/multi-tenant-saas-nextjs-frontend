"use client";

import { useEffect, useId, type ReactNode } from "react";
import { Loader2Icon } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";

import { useActiveTenant, useTenantBranding, useTenantContext } from "../queries";
import { generateTenantThemeCss, type TenantThemeInput } from "../theme";

export interface TenantThemeOverride extends TenantThemeInput {
  faviconUrl?: string | null;
  [key: string]: unknown;
}

interface TenantThemeProviderProps {
  children: ReactNode;
  /** Optional branding override (used by the live settings preview canvas) */
  overrideBranding?: TenantThemeOverride | null;
  /** Target CSS selector to apply tokens to (defaults to :root) */
  selector?: string;
  /** Show a loading screen until tenant context (permissions/modules) and branding finish loading */
  waitForReady?: boolean;
}

function WorkspaceShellSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading workspace"
      className="bg-background flex min-h-screen w-full"
    >
      <div className="border-border/60 hidden w-64 shrink-0 flex-col gap-4 border-r p-4 md:flex">
        <Skeleton className="h-9 w-40 rounded-lg" />
        <div className="space-y-2 pt-2">
          <Skeleton className="h-8 w-full rounded-lg" />
          <Skeleton className="h-8 w-full rounded-lg" />
          <Skeleton className="h-8 w-5/6 rounded-lg" />
          <Skeleton className="h-8 w-4/5 rounded-lg" />
          <Skeleton className="h-8 w-full rounded-lg" />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-border/60 flex h-14 items-center justify-between border-b px-6">
          <Skeleton className="h-5 w-44 rounded-md" />
          <div className="flex items-center gap-3">
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="size-8 rounded-full" />
          </div>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6">
          <Loader2Icon className="text-muted-foreground size-6 animate-spin" />
          <p className="text-muted-foreground text-sm">Loading workspace…</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Injects dynamic tenant CSS tokens (--primary, --accent, --ring, --radius)
 * and synchronizes the browser tab favicon with the active tenant's brand.
 */
export function TenantThemeProvider({
  children,
  overrideBranding,
  selector = ":root",
  waitForReady = false,
}: TenantThemeProviderProps) {
  const isControlled = overrideBranding !== undefined;
  const {
    activeTenant,
    activeSlug,
    isLoading: tenantsLoading,
  } = useActiveTenant({ enabled: !isControlled });
  const tenantIdentifier = activeTenant?.id ?? activeSlug;
  const { isLoading: contextLoading } = useTenantContext(tenantIdentifier ?? null, {
    enabled: !isControlled && waitForReady && Boolean(tenantIdentifier),
  });
  const { data: fetchedBranding, isLoading: brandingLoading } = useTenantBranding(
    activeTenant?.id,
    {
      enabled: !isControlled && Boolean(activeTenant?.id),
    },
  );
  const styleId = useId();

  const isShellLoading =
    waitForReady &&
    !isControlled &&
    (tenantsLoading ||
      (Boolean(tenantIdentifier) && contextLoading) ||
      (Boolean(activeTenant?.id) && brandingLoading));

  const branding = isControlled ? overrideBranding : fetchedBranding;
  const css = generateTenantThemeCss(branding, selector);

  // Synchronize dynamic favicon
  useEffect(() => {
    const faviconUrl = branding?.faviconUrl?.trim();
    if (!faviconUrl) return;

    let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
    const originalHref = link?.href ?? "/favicon.ico";

    if (!link) {
      link = document.createElement("link");
      link.rel = "shortcut icon";
      document.head.appendChild(link);
    }
    link.href = faviconUrl;

    return () => {
      if (link && originalHref) {
        link.href = originalHref;
      }
    };
  }, [branding?.faviconUrl]);

  return (
    <>
      <style
        id={`tenant-theme-${styleId.replace(/:/g, "")}`}
        dangerouslySetInnerHTML={{ __html: css }}
      />
      {isShellLoading ? <WorkspaceShellSkeleton /> : children}
    </>
  );
}
