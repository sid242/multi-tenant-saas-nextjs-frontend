"use client";

import {
  ControlledInput,
  ControlledSelect,
  ControlledSwitch,
  ControlledTextarea,
} from "@/components/molecules/forms";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { TENANT_FONTS } from "../../theme";

export function BrandingIdentityPanel({ disabled }: { disabled: boolean }) {
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Identity &amp; appearance</CardTitle>
          <CardDescription>
            Configure your workspace display name, typography, and surface styling.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <ControlledInput
              name="companyName"
              label="Company display name"
              required
              disabled={disabled}
            />
            <ControlledInput
              name="supportEmail"
              label="Support email"
              type="email"
              placeholder="support@company.com"
              disabled={disabled}
            />
            <ControlledSelect
              name="fontFamily"
              label="Interface font"
              options={Object.keys(TENANT_FONTS).map((value) => ({ value, label: value }))}
              returnPrimitiveValue
              disabled={disabled}
            />
            <ControlledSelect
              name="sidebarTheme"
              label="Sidebar theme"
              options={[
                { value: "DARK", label: "Dark" },
                { value: "LIGHT", label: "Light" },
                { value: "BRAND", label: "Brand" },
              ]}
              returnPrimitiveValue
              disabled={disabled}
            />
            <ControlledSelect
              name="borderRadius"
              label="Corner radius"
              options={[
                { value: "0", label: "Sharp" },
                { value: "0.375rem", label: "Subtle" },
                { value: "0.5rem", label: "Balanced" },
                { value: "0.75rem", label: "Rounded" },
                { value: "1rem", label: "Soft" },
              ]}
              returnPrimitiveValue
              disabled={disabled}
            />
          </div>
          <div className="bg-muted/25 rounded-xl border px-4 py-3">
            <ControlledSwitch
              name="hideWatermark"
              label="Hide platform watermark"
              disabled={disabled}
            />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Sign-in experience</CardTitle>
          <CardDescription>
            Customize the layout and messaging shown on your workspace sign-in page.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <ControlledSelect
              name="authLayout"
              label="Sign-in layout"
              options={[
                { value: "SPLIT", label: "Split screen" },
                { value: "CARD", label: "Centered card" },
              ]}
              returnPrimitiveValue
              disabled={disabled}
            />
            <ControlledInput
              name="authHeadline"
              label="Headline"
              maxLength={150}
              placeholder="Your workspace, connected."
              disabled={disabled}
            />
          </div>
          <ControlledTextarea
            name="authSubtitle"
            label="Supporting text"
            maxLength={300}
            placeholder="Everything your team needs in one place."
            disabled={disabled}
          />
        </CardContent>
      </Card>
    </>
  );
}
