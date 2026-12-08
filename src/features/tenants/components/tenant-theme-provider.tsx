"use client";

import { useEffect, useId, type ReactNode } from "react";

import { useActiveTenant, useTenantBranding } from "../queries";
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
}

/**
 * Injects dynamic tenant CSS tokens (--primary, --accent, --ring, --radius)
 * and synchronizes the browser tab favicon with the active tenant's brand.
 */
export function TenantThemeProvider({
  children,
  overrideBranding,
  selector = ":root",
}: TenantThemeProviderProps) {
  const isControlled = overrideBranding !== undefined;
  const { activeTenant } = useActiveTenant({ enabled: !isControlled });
  const { data: fetchedBranding } = useTenantBranding(activeTenant?.id, {
    enabled: !isControlled && Boolean(activeTenant?.id),
  });
  const styleId = useId();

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
      {children}
    </>
  );
}
