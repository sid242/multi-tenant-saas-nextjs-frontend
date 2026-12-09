"use client";

import { useState, type CSSProperties } from "react";
import { Maximize2Icon } from "lucide-react";
import { useFormContext, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { resolveStorageUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";

import { computeTenantThemeTokens, tenantFontStack } from "../../theme";
import { TenantLogo } from "../tenant-logo";
import type { BrandingFormValues } from "./branding-form.schema";

const PREVIEW_SCREENS = [
  { value: "app", label: "App" },
  { value: "auth", label: "Sign-in" },
  { value: "email", label: "Email" },
] as const;

export function BrandingPreview() {
  const form = useFormContext<BrandingFormValues>();
  const branding = { ...form.getValues(), ...useWatch({ control: form.control }) };
  const [view, setView] = useState<{ dark: boolean; screen: string; expanded: boolean }>({
    dark: false,
    screen: "app",
    expanded: false,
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
  const renderCanvas = (expanded = false) => (
    <div
      style={style}
      className={cn(
        "bg-background text-foreground @container flex flex-col justify-between overflow-hidden rounded-2xl border",
        expanded ? "min-h-130" : "min-h-112",
        view.dark && "dark",
      )}
    >
      {view.screen === "app" ? (
        <div className={cn("flex flex-1", expanded ? "min-h-120" : "min-h-102")}>
          <aside
            className="hidden w-36 shrink-0 space-y-5 p-4 @sm:block"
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
            <div className="space-y-2.5">
              <p className="text-xs font-semibold">Dashboard</p>
              <p className="text-xs opacity-80">Team</p>
              <p className="text-xs opacity-80">Settings</p>
            </div>
          </aside>
          <div className="min-w-0 flex-1 space-y-5 p-5">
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
        (() => {
          const coverUrl = branding.authCoverUrl
            ? resolveStorageUrl(branding.authCoverUrl)
            : undefined;
          const isSplit = branding.authLayout === "SPLIT";
          return (
            <div
              className={cn(
                "relative grid flex-1 overflow-hidden",
                expanded ? "min-h-120" : "min-h-102",
                isSplit && "@md:grid-cols-2",
              )}
            >
              {!isSplit && coverUrl && (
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
              )}
              {isSplit && (
                <div
                  className={cn(
                    "relative hidden flex-col justify-between gap-4 overflow-hidden p-6 @md:flex",
                    coverUrl ? "bg-slate-950 text-white" : "bg-primary text-primary-foreground",
                  )}
                >
                  {coverUrl && (
                    <>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-cover bg-center"
                        style={{ backgroundImage: `url("${coverUrl.replaceAll('"', "%22")}")` }}
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/35"
                      />
                    </>
                  )}
                  <div className="relative z-10 my-auto space-y-3">
                    <h3 className="text-xl font-bold text-balance">
                      {branding.authHeadline || "Your workspace, connected."}
                    </h3>
                    <p className={cn("text-sm", coverUrl && "text-white/85")}>
                      {branding.authSubtitle || "Everything your team needs in one place."}
                    </p>
                  </div>
                </div>
              )}
              <div
                className={cn(
                  "relative z-10 space-y-4 p-6",
                  !isSplit &&
                    "bg-card/90 mx-auto my-auto w-full max-w-xs rounded-xl border shadow-sm backdrop-blur-sm",
                )}
              >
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
          );
        })()
      ) : (
        <div className="flex-1 space-y-5 p-6">
          <TenantLogo tenant={{ name: branding.companyName }} branding={branding} />
          <h3 className="text-xl font-semibold">You’re invited</h3>
          <p className="text-muted-foreground text-sm">
            Join your team at {branding.companyName}. Your branded emails use the same palette and
            typography as your workspace.
          </p>
          <Button type="button">Accept invitation</Button>
          <div className="bg-accent text-accent-foreground rounded-xl p-4 font-mono text-sm">
            123 456
          </div>
          {branding.supportEmail && (
            <p className="text-muted-foreground text-xs">Need help? {branding.supportEmail}</p>
          )}
        </div>
      )}
      {!branding.hideWatermark && (
        <p className="text-muted-foreground border-t p-3 text-center text-xs">
          Powered by the platform
        </p>
      )}
    </div>
  );

  return (
    <Tabs
      value={view.screen}
      onValueChange={(screen) => setView((previous) => ({ ...previous, screen }))}
    >
      <Card className="xl:sticky xl:top-20">
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Live experience preview</CardTitle>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={view.dark}
                onClick={() => setView((previous) => ({ ...previous, dark: !previous.dark }))}
              >
                {view.dark ? "Dark" : "Light"} preview
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Expand preview"
                title="Expand preview"
                onClick={() => setView((previous) => ({ ...previous, expanded: true }))}
              >
                <Maximize2Icon className="size-3.5" />
              </Button>
            </div>
          </div>
          <TabsList aria-label="Branding preview screen" className="grid w-full grid-cols-3">
            {PREVIEW_SCREENS.map((item) => (
              <TabsTrigger key={item.value} value={item.value}>
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </CardHeader>
        <CardContent>
          <TabsContent value={view.screen}>{renderCanvas(false)}</TabsContent>
        </CardContent>
      </Card>

      <Dialog
        open={view.expanded}
        onOpenChange={(expanded) => setView((previous) => ({ ...previous, expanded }))}
      >
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <div>
                <DialogTitle>Live experience preview</DialogTitle>
                <DialogDescription>
                  Full-size preview of your workspace {view.screen} experience.
                </DialogDescription>
              </div>
              <div className="flex items-center gap-2">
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
            </div>
            <TabsList
              aria-label="Expanded branding preview screen"
              className="grid w-full grid-cols-3"
            >
              {PREVIEW_SCREENS.map((item) => (
                <TabsTrigger key={item.value} value={item.value}>
                  {item.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </DialogHeader>
          {renderCanvas(true)}
        </DialogContent>
      </Dialog>
    </Tabs>
  );
}
