"use client";

import { useState } from "react";
import { ChevronDownIcon } from "lucide-react";
import { useFormContext, useWatch } from "react-hook-form";

import { ControlledInput } from "@/components/molecules/forms";
import { StatusBadge } from "@/components/molecules/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { BRANDING_PRESETS, computeTenantThemeTokens, getContrastRatio } from "../../theme";
import type { BrandingFormValues } from "./branding-form.schema";

type ColorFieldName =
  | "primaryColor"
  | "accentColor"
  | "secondaryColor"
  | "primaryDarkColor"
  | "accentDarkColor"
  | "secondaryDarkColor";

function normalizeHex(value: string | undefined, fallback: string) {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed;
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return fallback;
}

function ColorField({
  name,
  label,
  fallback,
  disabled,
}: {
  name: ColorFieldName;
  label: string;
  fallback: string;
  disabled: boolean;
}) {
  const form = useFormContext<BrandingFormValues>();
  const currentValue = useWatch({ control: form.control, name });
  const pickerValue = normalizeHex(currentValue, fallback);

  return (
    <div className="flex items-end gap-2">
      <label
        className="border-border/80 bg-background relative mb-0.5 flex size-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border shadow-2xs"
        title={`Pick ${label.toLowerCase()}`}
      >
        <span
          aria-hidden
          className="size-6 rounded-md border border-black/10"
          style={{ backgroundColor: currentValue?.trim() ? pickerValue : "transparent" }}
        />
        <input
          type="color"
          aria-label={`${label} picker`}
          value={pickerValue}
          disabled={disabled}
          onChange={(event) => {
            form.setValue(name, event.target.value, {
              shouldDirty: true,
              shouldValidate: true,
            });
          }}
          className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
      </label>
      <div className="min-w-0 flex-1">
        <ControlledInput
          name={name}
          label={label}
          placeholder={fallback}
          disabled={disabled}
        />
      </div>
    </div>
  );
}

export function BrandingPalettePanel({ disabled }: { disabled: boolean }) {
  const form = useFormContext<BrandingFormValues>();
  const values = useWatch({ control: form.control });
  const hasDarkOverrides = Boolean(
    values.primaryDarkColor?.trim() ||
      values.accentDarkColor?.trim() ||
      values.secondaryDarkColor?.trim(),
  );
  const [showDarkOverrides, setShowDarkOverrides] = useState(hasDarkOverrides);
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
        <CardTitle>Palette &amp; contrast</CardTitle>
        <CardDescription>
          Pick a curated preset or customize your workspace brand colors.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <p className="text-muted-foreground text-xs font-medium">Theme presets</p>
          <div className="flex flex-wrap gap-2">
            {BRANDING_PRESETS.map((preset) => {
              const isSelected =
                values.primaryColor?.toLowerCase() === preset.primaryColor.toLowerCase() &&
                values.accentColor?.toLowerCase() === preset.accentColor.toLowerCase();
              return (
                <Button
                  key={preset.id}
                  type="button"
                  variant={isSelected ? "secondary" : "outline"}
                  size="sm"
                  disabled={disabled}
                  className={cn(isSelected && "ring-primary/40 ring-1")}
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
                    className="size-3 rounded-full border border-black/10"
                    style={{ backgroundColor: preset.primaryColor }}
                  />
                  {preset.name}
                </Button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <ColorField
            name="primaryColor"
            label="Primary color"
            fallback={tokens.primary}
            disabled={disabled}
          />
          <ColorField
            name="accentColor"
            label="Accent color"
            fallback={tokens.accent}
            disabled={disabled}
          />
          <ColorField
            name="secondaryColor"
            label="Secondary color (optional)"
            fallback="#64748b"
            disabled={disabled}
          />
        </div>

        <div className="border-border/70 rounded-xl border">
          <button
            type="button"
            onClick={() => setShowDarkOverrides((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-medium"
          >
            <div>
              <span className="text-foreground">Dark mode overrides (optional)</span>
              <span className="text-muted-foreground ml-2 font-normal">
                Auto-computed from light colors when left empty
              </span>
            </div>
            <ChevronDownIcon
              className={cn(
                "text-muted-foreground size-4 shrink-0 transition-transform",
                showDarkOverrides && "rotate-180",
              )}
            />
          </button>
          {showDarkOverrides && (
            <div className="border-border/70 grid gap-4 border-t p-4 sm:grid-cols-2">
              <ColorField
                name="primaryDarkColor"
                label="Primary dark override"
                fallback={tokens.darkPrimary}
                disabled={disabled}
              />
              <ColorField
                name="accentDarkColor"
                label="Accent dark override"
                fallback={tokens.darkAccent}
                disabled={disabled}
              />
              <ColorField
                name="secondaryDarkColor"
                label="Secondary dark override"
                fallback="#94a3b8"
                disabled={disabled}
              />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-muted-foreground text-xs font-medium">
            WCAG AA text contrast check
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {contrasts.map((item) => {
              const ratio = getContrastRatio(item.color, item.foreground);
              return (
                <div
                  key={item.name}
                  className="bg-muted/30 flex items-center justify-between rounded-lg border px-3 py-2 text-xs"
                >
                  <span className="text-foreground font-medium">{item.name}</span>
                  <StatusBadge
                    tone={ratio >= 4.5 ? "success" : "destructive"}
                    label={`${ratio.toFixed(2)}:1 · ${ratio >= 4.5 ? "AA pass" : "AA fail"}`}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
