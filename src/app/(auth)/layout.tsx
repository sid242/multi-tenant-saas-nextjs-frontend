import type { ReactNode } from "react";
import { headers } from "next/headers";
import Link from "next/link";
import { Building2, CheckCircle2, Layers, LockKeyhole, Shield } from "lucide-react";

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
    "Access your dedicated workspace, role-guarded resources, and everyday team collaboration tools.";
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
                  : "bg-sidebar border-sidebar-border text-sidebar-foreground relative hidden flex-col justify-between gap-6 overflow-hidden border-r p-10 lg:col-span-5 lg:flex"
              }
            >
              {coverUrl ? (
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
              ) : (
                <>
                  <div
                    aria-hidden="true"
                    className="from-primary/15 via-primary/5 pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] opacity-55"
                    style={{ backgroundSize: "20px 20px" }}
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

              <div className="relative z-10 my-auto max-w-md space-y-6 py-8">
                {!coverUrl && (
                  <div className="border-primary/20 bg-primary/10 relative flex size-32 items-center justify-center rounded-full border">
                    <div className="border-primary/30 bg-background/90 flex size-20 items-center justify-center rounded-2xl border shadow-lg backdrop-blur">
                      {resolved.branding?.logoUrl ? (
                        <Building2 aria-hidden="true" className="text-primary size-9" />
                      ) : (
                        <LockKeyhole aria-hidden="true" className="text-primary size-9" />
                      )}
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <div
                    className={
                      coverUrl
                        ? "inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur-md"
                        : "border-primary/30 bg-primary/10 text-primary inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold"
                    }
                  >
                    <Shield aria-hidden="true" className="size-3.5" />
                    <span>Secure Tenant Workspace</span>
                  </div>
                  <Typography
                    variant="h2"
                    color={coverUrl ? "white" : "default"}
                    className="text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-4xl"
                  >
                    {headline}
                  </Typography>
                  <Typography
                    variant="p"
                    color={coverUrl ? "white" : "muted"}
                    className={
                      coverUrl
                        ? "text-sm leading-relaxed text-pretty text-white/85"
                        : "text-sm leading-relaxed text-pretty"
                    }
                  >
                    {subtitle}
                  </Typography>
                </div>

                {!coverUrl && (
                  <ul className="space-y-2.5 pt-2 text-xs">
                    {[
                      "Tenant-scoped session & role boundaries",
                      "Enterprise SSO & two-factor authentication ready",
                      "Audited workspace activity & team collaboration",
                    ].map((item) => (
                      <li
                        key={item}
                        className="text-muted-foreground flex items-center gap-2.5 font-medium"
                      >
                        <CheckCircle2 aria-hidden="true" className="text-primary size-4 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Bottom Footer */}
              <div
                className={
                  coverUrl
                    ? "relative z-10 flex flex-wrap items-center justify-between gap-3 text-xs text-white/80"
                    : "text-muted-foreground relative z-10 flex flex-wrap items-center justify-between gap-3 text-xs"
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
            <div className="relative flex flex-1 flex-col overflow-hidden lg:col-span-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-28 right-0 size-80 rounded-full opacity-15 blur-3xl"
                style={{
                  background: "radial-gradient(circle, var(--primary) 0%, transparent 70%)",
                }}
              />

              {/* Header with mobile logo & theme toggle */}
              <header className="border-border/50 bg-background/80 relative z-10 flex h-16 items-center justify-between border-b px-4 backdrop-blur-sm sm:px-6">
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
              <main
                id="main"
                className="relative z-10 flex flex-1 items-center justify-center p-4 sm:p-8 lg:p-10"
              >
                <div className="w-full max-w-md space-y-5">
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
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] opacity-45"
              style={{ backgroundSize: "24px 24px" }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-1/2 h-96 w-full max-w-7xl -translate-x-1/2 rounded-full opacity-15 blur-3xl"
              style={{
                background: "radial-gradient(circle, var(--primary) 0%, transparent 70%)",
              }}
            />
          </>
        )}

        <header className="border-border/50 bg-background/80 relative z-10 flex h-16 items-center justify-between border-b px-4 backdrop-blur-sm sm:px-6">
          <Link href={ROUTES.MARKETING.HOME} className="inline-flex items-center gap-2.5">
            {resolved?.tenant ? (
              <TenantLogo
                variant="full"
                branding={resolved.branding ?? null}
                tenant={resolved.tenant}
                showName
              />
            ) : (
              <>
                <span className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-xl shadow-xs">
                  <Layers aria-hidden="true" className="size-4" />
                </span>
                <span className="text-lg font-semibold tracking-tight">{siteConfig.name}</span>
              </>
            )}
          </Link>
          <ThemeToggle />
        </header>

        <main id="main" className="relative z-10 grid flex-1 place-items-center p-4 sm:p-8 lg:p-10">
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
