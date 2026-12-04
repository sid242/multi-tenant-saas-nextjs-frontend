import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useCan, usePermission } from "@/lib/auth/capabilities";

import { whatsappKeys } from "../keys";
import { WhatsAppAccountTab } from "./whatsapp-account-tab";
import { WhatsAppPhoneNumbersTab } from "./whatsapp-phone-numbers-tab";

vi.mock("@/lib/auth/capabilities", () => ({ useCan: vi.fn(), usePermission: vi.fn() }));
beforeEach(() => {
  vi.mocked(useCan).mockReturnValue(true);
  vi.mocked(usePermission).mockReturnValue(true);
});

function renderAccount(rowAllowed: boolean, connected = true) {
  const client = new QueryClient();
  client.setQueryData(
    whatsappKeys.account(),
    connected
      ? {
          id: "account-1",
          displayName: "Visible account",
          wabaId: "waba-1",
          connectionStatus: "CONNECTED",
          canManage: rowAllowed,
        }
      : null,
  );
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <WhatsAppAccountTab />
    </QueryClientProvider>,
  );
}
function renderPhones(rowAllowed: boolean) {
  const client = new QueryClient();
  client.setQueryData(whatsappKeys.phoneNumbers(), [
    {
      id: "phone-1",
      displayPhoneNumber: "+15550000001",
      phoneNumberId: "provider-phone",
      isEnabled: true,
      isDefault: false,
      canManage: rowAllowed,
    },
  ]);
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <WhatsAppPhoneNumbersTab />
    </QueryClientProvider>,
  );
}

it("requires account row authorization for disconnect controls", () => {
  expect(renderAccount(true)).toContain("Disconnect Account");
  expect(renderAccount(false)).not.toContain("Disconnect Account");
});
it("keeps account creation separate from update policy", () => {
  vi.mocked(useCan).mockImplementation((_resource, action) => action !== "update");
  expect(renderAccount(true, false)).toContain("Connect WhatsApp Account");
  expect(renderAccount(true)).not.toContain("Disconnect Account");
  vi.mocked(useCan).mockImplementation((_resource, action) => action !== "create");
  expect(renderAccount(true, false)).not.toContain("Connect WhatsApp Account");
});
it("requires each phone row's update authorization", () => {
  expect(renderPhones(true)).toContain('role="switch"');
  expect(renderPhones(true)).toContain("Set Default");
  const denied = renderPhones(false);
  expect(denied).toContain("+15550000001");
  expect(denied).not.toContain('role="switch"');
  expect(denied).not.toContain("Set Default");
});
it("does not expose phone mutations through RBAC or PBAC alone", () => {
  vi.mocked(useCan).mockImplementation((_resource, action) => action === "read");
  expect(renderPhones(true)).not.toContain("Set Default");
  vi.mocked(useCan).mockReturnValue(true);
  vi.mocked(usePermission).mockImplementation(
    (permission) => permission !== TENANT_PERMISSIONS.WHATSAPP_PHONE_NUMBER_MANAGE,
  );
  expect(renderPhones(true)).not.toContain('role="switch"');
});
it("displays a token expiry warning banner when tokenExpiringSoon or RESTRICTED", () => {
  const client = new QueryClient();
  client.setQueryData(whatsappKeys.account(), {
    id: "account-2",
    displayName: "Expiring account",
    wabaId: "waba-2",
    connectionStatus: "CONNECTED",
    tokenExpiresAt: "2026-12-10T00:00:00.000Z",
    tokenExpiringSoon: true,
    canManage: true,
  });
  const warningHtml = renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <WhatsAppAccountTab />
    </QueryClientProvider>,
  );
  expect(warningHtml).toContain("WhatsApp access token expiring soon");

  client.setQueryData(whatsappKeys.account(), {
    id: "account-3",
    displayName: "Expired account",
    wabaId: "waba-3",
    connectionStatus: "RESTRICTED",
    tokenExpiresAt: "2026-12-01T00:00:00.000Z",
    tokenExpiringSoon: true,
    canManage: true,
  });
  const expiredHtml = renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <WhatsAppAccountTab />
    </QueryClientProvider>,
  );
  expect(expiredHtml).toContain("WhatsApp access token expired");
});
