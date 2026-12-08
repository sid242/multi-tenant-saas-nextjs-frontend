import type { TenantBranding } from "../../schemas";
import { computeTenantThemeTokens } from "../../theme";
import type { BrandingFormValues } from "./branding-form.schema";

export function brandingFormDefaults(
  branding?: TenantBranding | null,
  name = "Workspace",
): BrandingFormValues {
  const tokens = computeTenantThemeTokens(branding);
  return {
    companyName: branding?.companyName ?? name,
    primaryColor: tokens.primary,
    secondaryColor: branding?.secondaryColor ?? "",
    accentColor: tokens.accent,
    primaryDarkColor: branding?.primaryDarkColor ?? "",
    secondaryDarkColor: branding?.secondaryDarkColor ?? "",
    accentDarkColor: branding?.accentDarkColor ?? "",
    fontFamily: tokens.fontFamily,
    sidebarTheme: tokens.sidebarTheme,
    borderRadius: tokens.radius,
    logoUrl: branding?.logoUrl ?? null,
    logoDarkUrl: branding?.logoDarkUrl ?? null,
    faviconUrl: branding?.faviconUrl ?? null,
    authCoverUrl: branding?.authCoverUrl ?? null,
    authHeadline: branding?.authHeadline ?? "",
    authSubtitle: branding?.authSubtitle ?? "",
    authLayout: branding?.authLayout ?? "SPLIT",
    hideWatermark: branding?.hideWatermark ?? false,
    supportEmail: branding?.supportEmail ?? "",
  };
}
