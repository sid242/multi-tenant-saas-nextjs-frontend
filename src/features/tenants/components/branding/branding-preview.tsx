"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import { useFormContext, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { resolveStorageUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";

import { computeTenantThemeTokens, tenantFontStack } from "../../theme";
import { TenantLogo } from "../tenant-logo";
import type { BrandingFormValues } from "./branding-form.schema";

export function BrandingPreview() {
  const form = useFormContext<BrandingFormValues>();
  const branding = { ...form.getValues(), ...useWatch({ control: form.control }) };
  const [view, setView] = useState<{ dark: boolean; screen: string }>({
    dark: false,
    screen: "app",
  });
  const tokens = computeTenantThemeTokens(branding);
  const style = {
    "--primary": view.dark ? tokens.darkPrimary : tokens.primary,
    "--primary-foreground": view.dark ? tokens.darkPrimaryForeground : tokens.primaryForeground,
    "--accent": view.dark ? tokens.darkAccent : tokens.accent,
    "--accent-foreground": view.dark ? tokens.darkAccentForeground : tokens.accentForeground,
    "--radius": tokens.radius,
    fontFamily: tenantFontStack(tokens.fontFamily),
  } as CSSProperties;
  return (
    <Tabs
      value={view.screen}
      onValueChange={(screen) => setView((previous) => ({ ...previous, screen }))}
    >
      <Card className="xl:sticky xl:top-20">
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Live experience preview</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={view.dark}
              onClick={() => setView((previous) => ({ ...previous, dark: !previous.dark }))}
            >
              {view.dark ? "Dark" : "Light"} preview
            </Button>
          </div>
          <TabsList aria-label="Branding preview screen">
            <TabsTrigger value="app">App</TabsTrigger>
            <TabsTrigger value="auth">Sign-in</TabsTrigger>
            <TabsTrigger value="email">Email</TabsTrigger>
          </TabsList>
        </CardHeader>
        <CardContent>
          <TabsContent value={view.screen}>
            <div
              style={style}
              className={cn(
                "bg-background text-foreground @container min-h-90 overflow-hidden rounded-2xl border",
                view.dark && "dark",
              )}
            >
              {view.screen === "app" ? (
                <div className="flex min-h-90">
                  <aside
                    className="hidden w-24 shrink-0 space-y-5 p-3 @sm:block"
                    style={{
                      backgroundColor: view.dark ? tokens.darkSidebarBg : tokens.sidebarBg,
                      color: view.dark ? tokens.darkSidebarFg : tokens.sidebarFg,
                    }}
                  >
                    <TenantLogo
                      tenant={{ name: branding.companyName }}
                      branding={branding}
                      variant="icon"
                    />
                    <p className="text-xs font-semibold">Dashboard</p>
                    <p className="text-xs">Team</p>
                    <p className="text-xs">Settings</p>
                  </aside>
                  <div className="min-w-0 flex-1 space-y-5 p-4">
                    <h3 className="text-lg font-semibold text-balance">
                      Welcome to {branding.companyName}
                    </h3>
                    <div className="rounded-xl border p-4">
                      <p className="text-muted-foreground text-xs">Workspace activity</p>
                      <p className="mt-2 text-2xl font-semibold tabular-nums">128</p>
                    </div>
                    <Button
                      type="button"
                      className="h-auto min-h-10 w-full px-3 py-2 text-xs whitespace-normal"
                    >
                      Primary action
                    </Button>
                    <div className="bg-accent text-accent-foreground rounded-xl p-3 text-sm">
                      Accent surface
                    </div>
                  </div>
                </div>
              ) : view.screen === "auth" ? (
                <div
                  className={cn(
                    "grid min-h-90",
                    branding.authLayout === "SPLIT" && "@md:grid-cols-2",
                  )}
                >
                  {branding.authLayout === "SPLIT" && (
                    <div className="bg-primary text-primary-foreground relative hidden space-y-4 p-5 @md:block">
                      {branding.authCoverUrl && (
                        <Image
                          src={resolveStorageUrl(branding.authCoverUrl)}
                          alt=""
                          width={640}
                          height={360}
                          unoptimized
                          className="h-28 w-full rounded-xl object-cover"
                        />
                      )}
                      <h3 className="text-xl font-bold text-balance">
                        {branding.authHeadline || "Your workspace, connected."}
                      </h3>
                      <p className="text-sm">
                        {branding.authSubtitle || "Everything your team needs in one place."}
                      </p>
                    </div>
                  )}
                  <div className="space-y-4 p-5">
                    <TenantLogo tenant={{ name: branding.companyName }} branding={branding} />
                    <h3 className="font-semibold">Sign in</h3>
                    <p className="text-muted-foreground text-xs">Email address</p>
                    <div className="bg-muted h-10 rounded-xl border" />
                    <p className="text-muted-foreground text-xs">Password</p>
                    <div className="bg-muted h-10 rounded-xl border" />
                    <Button type="button" className="w-full">
                      Continue
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5 p-6">
                  <TenantLogo tenant={{ name: branding.companyName }} branding={branding} />
                  <h3 className="text-xl font-semibold">You’re invited</h3>
                  <p className="text-muted-foreground text-sm">
                    Join your team at {branding.companyName}. Your branded emails use the same
                    palette and typography as your workspace.
                  </p>
                  <Button type="button">Accept invitation</Button>
                  <div className="bg-accent text-accent-foreground rounded-xl p-4 font-mono text-sm">
                    123 456
                  </div>
                  {branding.supportEmail && (
                    <p className="text-muted-foreground text-xs">
                      Need help? {branding.supportEmail}
                    </p>
                  )}
                </div>
              )}
              {!branding.hideWatermark && (
                <p className="text-muted-foreground border-t p-3 text-center text-xs">
                  Powered by the platform
                </p>
              )}
            </div>
          </TabsContent>
        </CardContent>
      </Card>
    </Tabs>
  );
}
