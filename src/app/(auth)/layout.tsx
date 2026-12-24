import type { ReactNode } from "react";
import { headers } from "next/headers";
import Link from "next/link";
import { Building2, CheckCircle2, Layers, LockKeyhole, Shield, Sparkles } from "lucide-react";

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
                  ? "relative hidden flex-col justify-between gap-6 overflow-hidden bg-slate-950 p-8 text-white lg:col-span-5 lg:flex xl:p-10"
                  : "bg-sidebar border-sidebar-border text-sidebar-foreground relative hidden flex-col justify-between gap-6 overflow-hidden border-r p-8 lg:col-span-5 lg:flex xl:p-10"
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
                    className="from-primary/18 via-primary/6 pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-24 -bottom-24 size-72 rounded-full opacity-20 blur-3xl"
                    style={{
                      background: "radial-gradient(circle, var(--primary) 0%, transparent 70%)",
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] opacity-55"
                    style={{ backgroundSize: "20px 20px" }}
                  />
                </>
              )}

              <div className="relative z-10 flex items-center justify-between gap-3">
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
                <span
                  className={
                    coverUrl
                      ? "rounded-full border border-current/25 bg-current/10 px-2.5 py-0.5 text-xs font-medium backdrop-blur-sm"
                      : "bg-background/80 border-border/80 text-muted-foreground rounded-full border px-2.5 py-0.5 text-xs font-medium"
                  }
                >
                  Portal
                </span>
              </div>

              <div className="relative z-10 my-auto max-w-md space-y-5 py-4">
                {!coverUrl && (
                  <div className="bg-background/85 border-border/80 shadow-specular inline-flex items-center gap-3 rounded-2xl border p-2.5 pr-4 backdrop-blur-md">
                    <div className="bg-primary/12 text-primary flex size-11 items-center justify-center rounded-xl">
                      {resolved.branding?.logoUrl ? (
                        <Building2 aria-hidden="true" className="size-5" />
                      ) : (
                        <LockKeyhole aria-hidden="true" className="size-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <Typography variant="small" weight="semibold" as="div" className="truncate">
                        Dedicated Tenant Environment
                      </Typography>
                      <Typography variant="help" as="div" className="truncate font-mono text-xs">
                        {resolved.tenant.slug}
                      </Typography>
                    </div>
                  </div>
                )}

                <div className="space-y-2.5">
                  <div
                    className={
                      coverUrl
                        ? "inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur-md"
                        : "border-primary/25 bg-primary/10 text-primary inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
                    }
                  >
                    <Shield aria-hidden="true" className="size-3.5" />
                    <span>Zero-Trust Tenant Access</span>
                  </div>
                  <Typography
                    variant="h2"
                    color={coverUrl ? "white" : "default"}
                    className="text-3xl font-bold tracking-tight text-balance xl:text-4xl"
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
                  <div className="bg-background/70 border-border/70 space-y-2.5 rounded-2xl border p-4 backdrop-blur-sm">
                    <div className="text-foreground flex items-center gap-2 text-xs font-semibold">
                      <Sparkles aria-hidden="true" className="text-primary size-3.5" />
                      <span>Workspace safeguards active</span>
                    </div>
                    <ul className="space-y-2 text-xs">
                      {[
                        "Scoped member roles & PBAC resource boundaries",
                        "Enterprise SSO & hardware/TOTP two-factor security",
                        "Tamper-evident audit logs & isolated workspace data",
                      ].map((item) => (
                        <li
                          key={item}
                          className="text-muted-foreground flex items-center gap-2 font-medium"
                        >
                          <CheckCircle2
                            aria-hidden="true"
                            className="text-primary size-3.5 shrink-0"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Bottom Footer inside Showcase Panel */}
              <div
                className={
                  coverUrl
                    ? "relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs text-white/80"
                    : "text-muted-foreground relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs"
                }
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>
                    &copy; {new Date().getFullYear()} {tenantName}
                  </span>
                  {!branding?.hideWatermark && (
                    <>
                      <span>&bull;</span>
                      <span>Powered by {siteConfig.name}</span>
                    </>
                  )}
                </div>
                {supportEmail && (
                  <a href={`mailto:${supportEmail}`} className="underline underline-offset-2">
                    Contact support
                  </a>
                )}
              </div>
            </div>

            {/* Form Side (Desktop: 7 cols cleanly centered in 100dvh, Mobile: compact header) */}
            <div className="relative flex flex-1 flex-col lg:col-span-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 right-0 size-72 rounded-full opacity-15 blur-3xl"
                style={{
                  background: "radial-gradient(circle, var(--primary) 0%, transparent 70%)",
                }}
              />

              {/* Compact Mobile Header */}
              <header className="border-border/50 bg-background/85 relative z-10 flex h-14 items-center justify-between border-b px-4 backdrop-blur-sm lg:hidden">
                <Link href={ROUTES.MARKETING.HOME} className="flex items-center gap-2">
                  <TenantLogo
                    variant="full"
                    branding={resolved.branding}
                    tenant={resolved.tenant}
                    showName
                  />
                </Link>
                <ThemeToggle />
              </header>

              {/* Floating Desktop Theme Toggle (saves 64px top bar height on desktop) */}
              <div className="hidden lg:absolute lg:top-5 lg:right-6 lg:z-20 lg:block">
                <ThemeToggle />
              </div>

              {/* Main Form Center */}
              <main
                id="main"
                className="relative z-10 flex flex-1 items-center justify-center px-4 py-5 sm:px-8 lg:px-10 lg:py-6"
              >
                <div className="w-full max-w-md space-y-3">
                  {children}

                  {(supportEmail || !branding?.hideWatermark) && (
                    <div className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs lg:hidden">
                      {supportEmail && (
                        <a
                          href={`mailto:${supportEmail}`}
                          className="text-foreground font-medium underline underline-offset-2"
                        >
                          Contact support
                        </a>
                      )}
                      {!branding?.hideWatermark && (
                        <span>
                          Powered by{" "}
                          <span className="text-foreground/80 font-semibold">
                            {siteConfig.name}
                          </span>
                        </span>
                      )}
                    </div>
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
      <div className="bg-background selection:bg-primary/20 relative flex min-h-dvh flex-col overflow-x-hidden">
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
              className="pointer-events-none absolute top-0 left-1/2 h-80 w-full max-w-6xl -translate-x-1/2 rounded-full opacity-15 blur-3xl"
              style={{
                background: "radial-gradient(circle, var(--primary) 0%, transparent 70%)",
              }}
            />
          </>
        )}

        <header className="border-border/50 bg-background/80 relative z-10 flex h-14 items-center justify-between border-b px-4 backdrop-blur-sm sm:px-6">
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

        <main
          id="main"
          className="relative z-10 flex flex-1 items-center justify-center p-4 sm:p-6"
        >
          <div className="w-full max-w-md space-y-3">
            {children}
            {(supportEmail || !branding?.hideWatermark) && (
              <div className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs">
                {supportEmail && (
                  <a
                    href={`mailto:${supportEmail}`}
                    className="text-foreground font-medium underline underline-offset-2"
                  >
                    Contact {tenantName} support
                  </a>
                )}
                {!branding?.hideWatermark && (
                  <span>
                    Powered by{" "}
                    <span className="text-foreground/80 font-semibold">{siteConfig.name}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </TenantThemeProvider>
  );
}
