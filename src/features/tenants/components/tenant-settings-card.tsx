"use client";

import { useState } from "react";
import { Building2Icon, GlobeIcon, LayersIcon, ShieldCheckIcon, SparklesIcon } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  hasTenantPermission,
  TENANT_PERMISSIONS,
  useActiveTenant,
  useTenantContext,
  useTenantModules,
  useTenantSettings,
  useToggleTenantModule,
  useUpdateTenant,
  useUpdateTenantSettings,
  type TenantModule,
  type TenantPlan,
} from "@/features/tenants";

import { ChangeSlugDialog } from "./change-slug-dialog";

interface TenantSettingsFormState {
  orgName: string;
  selectedPlan: TenantPlan;
  allowSupportAccess: boolean;
}

interface WorkspacePreferencesFormState {
  legalName: string;
  supportEmail: string;
  country: string;
  timezone: string;
  locale: string;
  currency: string;
}

const TENANT_PLAN_SELECT_OPTIONS: Array<{ value: TenantPlan; label: string }> = [
  { value: "FREE", label: "Free Tier (Community)" },
  { value: "PRO", label: "Pro Tier (Growth & Collaboration)" },
  { value: "ENTERPRISE", label: "Enterprise (Dedicated Resources)" },
];

/** Renders the tenant settings card component. */
export function TenantSettingsCard() {
  const { activeTenant, activeTenantId } = useActiveTenant();
  const { data: tenantContext } = useTenantContext(
    activeTenant?.slug || activeTenantId || undefined,
  );
  const canUpdateTenant = hasTenantPermission(
    tenantContext?.permissions,
    TENANT_PERMISSIONS.TENANTS_UPDATE,
  );
  const canReadModules = hasTenantPermission(tenantContext?.permissions, [
    TENANT_PERMISSIONS.MODULES_READ,
    TENANT_PERMISSIONS.ROLES_READ,
  ]);
  const canUpdateModules = hasTenantPermission(
    tenantContext?.permissions,
    TENANT_PERMISSIONS.MODULES_MANAGE,
  );
  const updateTenantMutation = useUpdateTenant(activeTenantId ?? "");
  const { data: workspaceSettings, isLoading: settingsLoading } = useTenantSettings(
    activeTenantId ?? "",
  );
  const updateSettingsMutation = useUpdateTenantSettings(activeTenantId ?? "");
  const { data: modules = [], isLoading: modulesLoading } = useTenantModules(activeTenantId, {
    enabled: Boolean(activeTenantId) && canReadModules,
  });
  const toggleModuleMutation = useToggleTenantModule(activeTenantId ?? "");

  const [changeSlugOpen, setChangeSlugOpen] = useState(false);
  const [formState, setFormState] = useState<TenantSettingsFormState>({
    orgName: activeTenant?.name ?? "",
    selectedPlan: (activeTenant?.plan ?? "PRO") as TenantPlan,
    allowSupportAccess:
      (activeTenant as unknown as { allowSupportAccess?: boolean })?.allowSupportAccess ?? true,
  });
  const [prefsDraft, setPrefsDraft] = useState<Partial<WorkspacePreferencesFormState>>({});
  const prefsState: WorkspacePreferencesFormState = {
    legalName: prefsDraft.legalName ?? workspaceSettings?.legalName ?? "",
    supportEmail: prefsDraft.supportEmail ?? workspaceSettings?.supportEmail ?? "",
    country: prefsDraft.country ?? workspaceSettings?.country ?? "US",
    timezone: prefsDraft.timezone ?? workspaceSettings?.timezone ?? "UTC",
    locale: prefsDraft.locale ?? workspaceSettings?.locale ?? "en-US",
    currency: prefsDraft.currency ?? workspaceSettings?.currency ?? "USD",
  };

  const handleSavePreferences = async () => {
    if (!activeTenantId) return;
    try {
      await updateSettingsMutation.mutateAsync({
        legalName: prefsState.legalName.trim() || null,
        supportEmail: prefsState.supportEmail.trim() || null,
        country: prefsState.country.trim() || "US",
        timezone: prefsState.timezone.trim() || "UTC",
        locale: prefsState.locale.trim() || "en-US",
        currency: (prefsState.currency.trim() || "USD").toUpperCase(),
      });
      setPrefsDraft({});
      toast.success("Workspace regional and legal preferences updated!");
    } catch {
      toast.error("Failed to update workspace preferences.");
    }
  };

  const handleUpdate = async () => {
    if (!formState.orgName.trim() || !activeTenantId) return;
    try {
      await updateTenantMutation.mutateAsync({
        name: formState.orgName.trim(),
        plan: formState.selectedPlan,
        allowSupportAccess: formState.allowSupportAccess,
      });
      toast.success("Workspace profile updated successfully!");
    } catch {
      toast.error("Failed to update workspace details.");
    }
  };

  const handleToggleModule = async (moduleId: string, current: boolean) => {
    if (!activeTenantId) return;
    try {
      await toggleModuleMutation.mutateAsync({ moduleId, isEnabled: !current });
      toast.success("Feature module status updated.");
    } catch {
      toast.error("Failed to update feature module.");
    }
  };

  return (
    <div className="grid gap-6">
      <Card className="border-border/80 rounded-2xl shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Building2Icon className="text-primary size-4" /> Organization Workspace Details
          </CardTitle>
          <CardDescription className="text-xs">
            Manage your organization name, slug, and subscription plan tier.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="org-name-input" className="text-muted-foreground text-xs font-medium">
              Organization Name
            </Label>
            <Input
              id="org-name-input"
              value={formState.orgName}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, orgName: e?.target?.value ?? "" }))
              }
              placeholder="e.g. Acme Corporation"
              className="border-border/80 h-10 rounded-xl text-xs"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="plan-select" className="text-muted-foreground text-xs font-medium">
              Subscription Plan
            </Label>
            <Select
              value={formState.selectedPlan}
              onValueChange={(val) =>
                setFormState((prev) => ({ ...prev, selectedPlan: val as TenantPlan }))
              }
            >
              <SelectTrigger id="plan-select" className="border-border/80 h-10 rounded-xl text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-border/80 rounded-xl shadow-md">
                {TENANT_PLAN_SELECT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-muted-foreground flex items-center gap-2 text-xs">
              <span>Workspace identifier:</span>
              <span className="text-foreground font-mono font-semibold">{activeTenant?.slug}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setChangeSlugOpen(true)}
                disabled={!canUpdateTenant}
                className="h-6 px-2 text-xs"
              >
                Change Slug
              </Button>
            </div>
            <Button
              onClick={handleUpdate}
              disabled={
                updateTenantMutation.isPending || !formState.orgName.trim() || !canUpdateTenant
              }
              className="h-10 gap-2 rounded-xl text-xs shadow-xs"
            >
              <SparklesIcon className="size-3.5" />
              {updateTenantMutation.isPending ? "Updating…" : "Save Changes"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <ChangeSlugDialog
        open={changeSlugOpen}
        onOpenChange={setChangeSlugOpen}
        tenantId={activeTenantId ?? ""}
        currentSlug={activeTenant?.slug ?? ""}
      />

      <Card className="border-border/80 rounded-2xl shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <GlobeIcon className="text-primary size-4" /> Regional, Legal &amp; Contact Preferences
          </CardTitle>
          <CardDescription className="text-xs">
            Canonical workspace settings for legal entity identity, locale, timezone, and currency.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="legal-name-input" className="text-muted-foreground text-xs font-medium">
              Legal Entity Name
            </Label>
            <Input
              id="legal-name-input"
              value={prefsState.legalName}
              onChange={(e) =>
                setPrefsDraft((prev) => ({ ...prev, legalName: e?.target?.value ?? "" }))
              }
              disabled={settingsLoading}
              placeholder="e.g. Acme Corporation Pvt. Ltd."
              className="border-border/80 h-10 rounded-xl text-xs"
            />
          </div>

          <div className="grid gap-2">
            <Label
              htmlFor="support-email-input"
              className="text-muted-foreground text-xs font-medium"
            >
              Workspace Support Email
            </Label>
            <Input
              id="support-email-input"
              type="email"
              value={prefsState.supportEmail}
              onChange={(e) =>
                setPrefsDraft((prev) => ({ ...prev, supportEmail: e?.target?.value ?? "" }))
              }
              disabled={settingsLoading}
              placeholder="support@company.com"
              className="border-border/80 h-10 rounded-xl text-xs"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="country-input" className="text-muted-foreground text-xs font-medium">
              Country
            </Label>
            <Input
              id="country-input"
              value={prefsState.country}
              onChange={(e) =>
                setPrefsDraft((prev) => ({ ...prev, country: e?.target?.value ?? "" }))
              }
              disabled={settingsLoading}
              placeholder="US"
              className="border-border/80 h-10 rounded-xl text-xs"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="timezone-input" className="text-muted-foreground text-xs font-medium">
              Timezone
            </Label>
            <Input
              id="timezone-input"
              value={prefsState.timezone}
              onChange={(e) =>
                setPrefsDraft((prev) => ({ ...prev, timezone: e?.target?.value ?? "" }))
              }
              disabled={settingsLoading}
              placeholder="UTC"
              className="border-border/80 h-10 rounded-xl text-xs"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="locale-input" className="text-muted-foreground text-xs font-medium">
              Locale
            </Label>
            <Input
              id="locale-input"
              value={prefsState.locale}
              onChange={(e) =>
                setPrefsDraft((prev) => ({ ...prev, locale: e?.target?.value ?? "" }))
              }
              disabled={settingsLoading}
              placeholder="en-US"
              className="border-border/80 h-10 rounded-xl text-xs"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="currency-input" className="text-muted-foreground text-xs font-medium">
              Currency (ISO-4217)
            </Label>
            <Input
              id="currency-input"
              maxLength={3}
              value={prefsState.currency}
              onChange={(e) =>
                setPrefsDraft((prev) => ({
                  ...prev,
                  currency: (e?.target?.value ?? "").toUpperCase(),
                }))
              }
              disabled={settingsLoading}
              placeholder="USD"
              className="border-border/80 h-10 rounded-xl font-mono text-xs uppercase"
            />
          </div>

          <div className="flex justify-end pt-2 sm:col-span-2">
            <Button
              onClick={handleSavePreferences}
              disabled={
                updateSettingsMutation.isPending ||
                settingsLoading ||
                !activeTenantId ||
                !canUpdateTenant
              }
              className="h-10 gap-2 rounded-xl text-xs shadow-xs"
            >
              <SparklesIcon className="size-3.5" />
              {updateSettingsMutation.isPending ? "Saving…" : "Save Preferences"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {canReadModules ? (
        <Card className="border-border/80 rounded-2xl shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <LayersIcon className="text-info size-4" /> Feature Entitlements & Modules
            </CardTitle>
            <CardDescription className="text-xs">
              Enable or disable workspace features and modules for your organization.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {modulesLoading ? (
              <div className="text-muted-foreground animate-pulse p-6 text-center text-xs">
                Loading workspace feature entitlements…
              </div>
            ) : (
              <div className="divide-border/50 divide-y">
                {modules.map((mod: TenantModule) => (
                  <div
                    key={mod.id}
                    className="hover:bg-accent/30 flex items-center justify-between px-4 py-3 transition-colors sm:px-6"
                  >
                    <div className="grid gap-0.5 leading-tight">
                      <div className="flex items-center gap-2">
                        <span className="text-foreground text-xs font-semibold">{mod.name}</span>
                        <Badge variant="outline" className="font-mono text-xs">
                          {mod.key}
                        </Badge>
                      </div>
                      {mod.description && (
                        <span className="text-muted-foreground text-xs">{mod.description}</span>
                      )}
                    </div>

                    <Switch
                      checked={mod.isEnabled}
                      onCheckedChange={() => handleToggleModule(mod.id, mod.isEnabled)}
                      disabled={toggleModuleMutation.isPending || !canUpdateModules}
                      aria-label={`Toggle ${mod.name}`}
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}
      <Card className="border-border/80 rounded-2xl shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <ShieldCheckIcon className="text-success size-4" /> Platform Support Delegation
          </CardTitle>
          <CardDescription className="text-xs">
            Authorize platform engineering and support staff to temporarily access your workspace
            for troubleshooting.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="grid gap-0.5 leading-tight">
              <span className="text-foreground text-xs font-semibold">
                Allow Support Impersonation
              </span>
              <span className="text-muted-foreground text-xs">
                When disabled, internal SaaS support staff are strictly prohibited from entering
                this workspace.
              </span>
            </div>
            <Switch
              checked={formState.allowSupportAccess}
              onCheckedChange={async (checked) => {
                setFormState((prev) => ({ ...prev, allowSupportAccess: checked }));
                if (activeTenantId) {
                  try {
                    await updateTenantMutation.mutateAsync({ allowSupportAccess: checked });
                    toast.success(checked ? "Support access enabled." : "Support access revoked.");
                  } catch {
                    toast.error("Failed to update support access setting.");
                  }
                }
              }}
              disabled={updateTenantMutation.isPending || !canUpdateTenant}
              aria-label="Allow Support Impersonation"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
