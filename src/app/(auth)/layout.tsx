import type { ReactNode } from "react";
import { headers } from "next/headers";
import Link from "next/link";
import { Shield } from "lucide-react";

import { ThemeToggle } from "@/components/molecules/theme-toggle";
import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { TenantLogo, TenantThemeProvider } from "@/features/tenants";
import { tenantSlugFromPath } from "@/lib/auth/paths";
import { resolvePublicTenant } from "@/lib/server/tenant-resolver";
import { resolveStorageUrl } from "@/lib/storage";

/** Renders the auth layout component. */
export default async function AuthLayout({ children }: { children: ReactNode }) {
  const headerList = await headers();
  const host = headerList.get("host") ?? undefined;
  const xPathname = headerList.get("x-pathname") ?? "";

  let querySlug: string | undefined;
  try {
    const parsedUrl = new URL(`http://localhost${xPathname}`);
    querySlug = parsedUrl.searchParams.get("tenant") ?? undefined;
    if (!querySlug) {
      const pathSlug = tenantSlugFromPath(parsedUrl.pathname);
      if (pathSlug) querySlug = pathSlug;
    }
  } catch {
    querySlug = undefined;
  }

  const resolved = await resolvePublicTenant({ host, slug: querySlug });
  const branding = resolved?.branding;
  const layout = (branding?.authLayout as "SPLIT" | "CARD") || "SPLIT";
  const coverUrl = branding?.authCoverUrl ? resolveStorageUrl(branding.authCoverUrl) : undefined;
  const tenantName: string =
    (branding?.companyName as string | undefined) || resolved?.tenant?.name || siteConfig.name;
  const headline: string =
    (branding?.authHeadline as string | undefined) ||
    (resolved?.tenant?.name ? `Welcome to ${resolved.tenant.name}` : siteConfig.name);
  const subtitle: string =
    (branding?.authSubtitle as string | undefined) ||
    "Access your dedicated workspace, secure resources, and team collaboration tools.";
  const supportEmail = branding?.supportEmail;

  // Split-screen Layout for Tenant Authentication
  if (resolved?.tenant && layout === "SPLIT") {
    return (
      <TenantThemeProvider overrideBranding={resolved?.branding ?? null}>
        <div className="bg-background min-h-dvh">
          <div className="grid min-h-dvh lg:grid-cols-12">
            <div
              className={
                coverUrl
                  ? "relative hidden flex-col justify-between gap-6 overflow-hidden bg-slate-950 p-10 text-white lg:col-span-5 lg:flex"
                  : "bg-primary text-primary-foreground hidden flex-col justify-between gap-6 p-10 lg:col-span-5 lg:flex"
              }
            >
              {coverUrl && (
                <>
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-cover bg-center transition-transform duration-700"
                    style={{ backgroundImage: `url("${coverUrl.replaceAll('"', "%22")}")` }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/35"
                  />
                </>
              )}

              <div className="relative z-10">
                <Link
                  href={ROUTES.MARKETING.HOME}
                  className="inline-flex items-center gap-2.5 font-semibold"
                >
                  <TenantLogo
                    variant="full"
                    branding={resolved.branding}
                    tenant={resolved.tenant}
                    showName={false}
                  />
                  <span>{tenantName}</span>
                </Link>
              </div>

              <div className="relative z-10 my-auto max-w-md space-y-5 py-8">
                <div className="space-y-3">
                  <div
                    className={
                      coverUrl
                        ? "inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur-md"
                        : "border-primary-foreground/35 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold"
                    }
                  >
                    <Shield aria-hidden="true" className="size-3.5" />
                    <span>Secure Tenant Workspace</span>
                  </div>
                  <Typography
                    variant="h1"
                    color="white"
                    className="text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-4xl"
                  >
                    {headline}
                  </Typography>
                  <Typography
                    variant="p"
                    color="white"
                    className={
                      coverUrl
                        ? "text-sm leading-relaxed text-pretty text-white/85"
                        : "text-sm leading-relaxed text-pretty"
                    }
                  >
                    {subtitle}
                  </Typography>
                </div>
              </div>

              {/* Bottom Footer */}
              <div
                className={
                  coverUrl
                    ? "relative z-10 flex flex-wrap items-center justify-between gap-3 text-xs text-white/80"
                    : "relative z-10 flex flex-wrap items-center justify-between gap-3 text-xs"
                }
              >
                <span>
                  &copy; {new Date().getFullYear()} {tenantName}
                </span>
                {supportEmail && (
                  <a href={`mailto:${supportEmail}`} className="underline underline-offset-2">
                    Contact Support
                  </a>
                )}
              </div>
            </div>

            {/* Form Side (Desktop: 7 cols, Mobile: full) */}
            <div className="flex flex-1 flex-col lg:col-span-7">
              {/* Header with mobile logo & theme toggle */}
              <header className="border-border/40 flex h-16 items-center justify-between border-b px-6">
                <div className="flex items-center gap-2 lg:hidden">
                  <Link href={ROUTES.MARKETING.HOME} className="flex items-center gap-2">
                    <TenantLogo
                      variant="full"
                      branding={resolved.branding}
                      tenant={resolved.tenant}
                      showName
                    />
                  </Link>
                </div>
                <div className="ml-auto flex items-center gap-3">
                  <ThemeToggle />
                </div>
              </header>

              {/* Main Form Center */}
              <main id="main" className="flex flex-1 items-center justify-center p-6 sm:p-10">
                <div className="w-full max-w-md space-y-6">
                  {children}

                  {supportEmail && (
                    <Typography variant="help" className="text-center">
                      Having trouble signing in?{" "}
                      <a
                        href={`mailto:${supportEmail}`}
                        className="text-foreground font-medium underline underline-offset-2"
                      >
                        Contact organization admin
                      </a>
                    </Typography>
                  )}

                  {!branding?.hideWatermark && (
                    <Typography variant="help" className="text-center">
                      Powered by{" "}
                      <span className="text-foreground/80 font-semibold">{siteConfig.name}</span>
                    </Typography>
                  )}
                </div>
              </main>
            </div>
          </div>
        </div>
      </TenantThemeProvider>
    );
  }

  // Centered Card Layout (Default & Platform)
  return (
    <TenantThemeProvider overrideBranding={resolved?.branding ?? null}>
      <div className="bg-background selection:bg-primary/20 relative flex min-h-dvh flex-col overflow-hidden">
        {resolved?.tenant && coverUrl ? (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 scale-105 bg-cover bg-center opacity-25 blur-[2px]"
              style={{ backgroundImage: `url("${coverUrl.replaceAll('"', "%22")}")` }}
            />
            <div
              aria-hidden="true"
              className="from-background/80 via-background/75 to-background/90 pointer-events-none absolute inset-0 bg-gradient-to-b"
            />
          </>
        ) : (
          /* Ambient background brand glow */
          <div
            className="pointer-events-none absolute top-0 left-1/2 h-96 w-full max-w-7xl -translate-x-1/2 rounded-full opacity-15 blur-3xl"
            style={{
              background: "radial-gradient(circle, var(--primary) 0%, transparent 70%)",
            }}
          />
        )}

        <header className="border-border/40 relative z-10 flex h-16 items-center justify-between border-b px-6">
          <Link href={ROUTES.MARKETING.HOME} className="flex items-center gap-2">
            {resolved?.tenant ? (
              <TenantLogo
                variant="full"
                branding={resolved.branding ?? null}
                tenant={resolved.tenant}
                showName
              />
            ) : (
              <span className="text-lg font-semibold tracking-tight">{siteConfig.name}</span>
            )}
          </Link>
          <ThemeToggle />
        </header>

        <main id="main" className="relative z-10 grid flex-1 place-items-center p-6 sm:p-10">
          <div className="w-full max-w-md space-y-4">
            {children}
            {supportEmail && (
              <Typography variant="help" className="text-center">
                Having trouble?{" "}
                <a
                  href={`mailto:${supportEmail}`}
                  className="text-foreground font-medium underline underline-offset-2"
                >
                  Contact {tenantName} support
                </a>
              </Typography>
            )}
            {!branding?.hideWatermark && (
              <Typography variant="help" className="text-center">
                Powered by{" "}
                <span className="text-foreground/80 font-semibold">{siteConfig.name}</span>
              </Typography>
            )}
          </div>
        </main>
      </div>
    </TenantThemeProvider>
  );
}
