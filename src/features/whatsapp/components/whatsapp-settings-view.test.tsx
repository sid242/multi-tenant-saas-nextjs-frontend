import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useTenantContext } from "@/features/tenants";
import { useCan } from "@/lib/auth/capabilities";

import { WhatsAppSettingsView } from "./whatsapp-settings-view";

vi.mock("@/lib/auth/capabilities", () => ({ useCan: vi.fn() }));
beforeEach(() => vi.mocked(useCan).mockReturnValue(true));

vi.mock("@/features/tenants", () => {
  const useTenantContext = vi.fn();
  const hasTenantPermission = (permissions: string[] | undefined, permission: string | string[]) =>
    [permission].flat().some((key) => permissions?.includes(key));

  return {
    useTenantContext,
    hasTenantPermission,
    TenantPermissionGate: ({
      permission,
      children,
    }: {
      permission: string[];
      children: ReactNode;
    }) =>
      hasTenantPermission(useTenantContext()?.data?.permissions, permission) ? (
        children
      ) : (
        <p>Access Restricted</p>
      ),
  };
});

vi.mock("@/lib/i18n", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("./whatsapp-campaigns-tab", () => ({ WhatsAppCampaignsTab: () => <p>Campaign list</p> }));

function renderSettings(permissions: string[], initialTab?: "account" | "conversations") {
  vi.mocked(useTenantContext).mockReturnValue({
    data: { permissions },
  } as ReturnType<typeof useTenantContext>);
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <WhatsAppSettingsView initialTab={initialTab} />
    </QueryClientProvider>,
  );
}

it("opens the first allowed tab for a campaign reader who cannot read the business account", () => {
  const html = renderSettings([TENANT_PERMISSIONS.WHATSAPP_CAMPAIGN_READ]);
  expect(html).toContain("Campaign list");
  expect(html).toContain("whatsapp.campaigns");
  expect(html).not.toContain("whatsapp.overview");
  expect(html).not.toContain("whatsapp.account");
  expect(html).toContain('aria-orientation="horizontal"');
  expect(html).not.toContain('aria-orientation="vertical"');
});

it("blocks direct access to an explicit disallowed WhatsApp tab route", () => {
  const html = renderSettings([TENANT_PERMISSIONS.WHATSAPP_CONVERSATION_READ], "account");
  expect(html).toContain("You do not have permission to access this WhatsApp section.");
  expect(html).not.toContain('role="tablist"');
});

it("restricts direct settings access when the member has no WhatsApp read permission", () => {
  const html = renderSettings([TENANT_PERMISSIONS.TENANTS_UPDATE]);
  expect(html).toContain("Access Restricted");
  expect(html).not.toContain('role="tablist"');
});

it("hides governed tabs when read RBAC exists without resource policy access", () => {
  vi.mocked(useCan).mockReturnValue(false);
  const html = renderSettings([
    TENANT_PERMISSIONS.WHATSAPP_CAMPAIGN_READ,
    TENANT_PERMISSIONS.WHATSAPP_TEMPLATE_READ,
    TENANT_PERMISSIONS.WHATSAPP_CONVERSATION_READ,
    TENANT_PERMISSIONS.WHATSAPP_MESSAGE_READ,
  ]);
  expect(html).toContain("Access Restricted");
  expect(html).not.toContain('role="tablist"');
});
