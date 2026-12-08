"use client";

import {
  ControlledInput,
  ControlledSelect,
  ControlledSwitch,
  ControlledTextarea,
} from "@/components/molecules/forms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { TENANT_FONTS } from "../../theme";

export function BrandingIdentityPanel({ disabled }: { disabled: boolean }) {
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Identity & typography</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <ControlledInput
            name="companyName"
            label="Company display name"
            required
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
          <ControlledInput
            name="supportEmail"
            label="Support email"
            type="email"
            disabled={disabled}
          />
          <ControlledSwitch
            name="hideWatermark"
            label="Hide platform watermark"
            disabled={disabled}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Sign-in experience</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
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
            disabled={disabled}
          />
          <ControlledTextarea
            name="authSubtitle"
            label="Supporting text"
            maxLength={300}
            disabled={disabled}
          />
        </CardContent>
      </Card>
    </>
  );
}
