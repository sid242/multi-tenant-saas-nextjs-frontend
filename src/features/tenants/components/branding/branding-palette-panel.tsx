"use client";

import { useFormContext, useWatch } from "react-hook-form";

import { ControlledInput } from "@/components/molecules/forms";
import { StatusBadge } from "@/components/molecules/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { BRANDING_PRESETS, computeTenantThemeTokens, getContrastRatio } from "../../theme";
import type { BrandingFormValues } from "./branding-form.schema";

export function BrandingPalettePanel({ disabled }: { disabled: boolean }) {
  const form = useFormContext<BrandingFormValues>();
  const values = useWatch({ control: form.control });
  const tokens = computeTenantThemeTokens(values);
  const contrasts = [
    { name: "Primary light", color: tokens.primary, foreground: tokens.primaryForeground },
    { name: "Accent light", color: tokens.accent, foreground: tokens.accentForeground },
    { name: "Primary dark", color: tokens.darkPrimary, foreground: tokens.darkPrimaryForeground },
    { name: "Accent dark", color: tokens.darkAccent, foreground: tokens.darkAccentForeground },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Palette & contrast</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {BRANDING_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => {
                form.reset(
                  {
                    ...form.getValues(),
                    primaryColor: preset.primaryColor,
                    secondaryColor: preset.secondaryColor,
                    accentColor: preset.accentColor,
                    primaryDarkColor: preset.primaryDarkColor,
                    secondaryDarkColor: preset.secondaryDarkColor,
                    accentDarkColor: preset.accentDarkColor,
                    fontFamily: preset.fontFamily,
                    sidebarTheme: preset.sidebarTheme,
                    borderRadius: preset.borderRadius,
                  },
                  { keepDefaultValues: true },
                );
              }}
            >
              <span
                aria-hidden
                className="size-3 rounded-full"
                style={{ backgroundColor: preset.primaryColor }}
              />
              {preset.name}
            </Button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ["primaryColor", "Primary color"],
              ["accentColor", "Accent color"],
              ["secondaryColor", "Secondary color (optional)"],
              ["primaryDarkColor", "Primary dark override"],
              ["accentDarkColor", "Accent dark override"],
              ["secondaryDarkColor", "Secondary dark override"],
            ] as const
          ).map(([name, label]) => (
            <ControlledInput
              key={name}
              name={name}
              label={label}
              placeholder="Hex color"
              disabled={disabled}
            />
          ))}
        </div>
        <p className="text-muted-foreground text-xs">
          Leave dark overrides empty to compute them automatically. Text contrast is evaluated
          against the foreground used by the application.
        </p>
        <div className="flex flex-wrap gap-2">
          {contrasts.map((item) => {
            const ratio = getContrastRatio(item.color, item.foreground);
            return (
              <StatusBadge
                key={item.name}
                tone={ratio >= 4.5 ? "success" : "destructive"}
                label={`${item.name}: ${ratio.toFixed(2)}:1 · ${ratio >= 4.5 ? "AA pass" : "AA fail"}`}
              />
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
