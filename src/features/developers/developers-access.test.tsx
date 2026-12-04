import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useCan, usePermission } from "@/lib/auth/capabilities";

import { ApiKeysCard } from "./components/api-keys-card";
import { WebhooksCard } from "./components/webhooks-card";
import { developerKeys } from "./keys";

vi.mock("@/lib/auth/capabilities", () => ({ useCan: vi.fn(), usePermission: vi.fn() }));
vi.mock("@/features/tenants", () => ({
  useActiveTenant: () => ({ activeTenant: { id: "tenant-1", name: "Acme" } }),
}));

beforeEach(() => {
  vi.mocked(useCan).mockReturnValue(true);
  vi.mocked(usePermission).mockReturnValue(true);
});

it("aligns developer permission constants with canonical backend keys", () => {
  expect(TENANT_PERMISSIONS.API_KEYS_READ).toBe("api_keys:read");
  expect(TENANT_PERMISSIONS.API_KEYS_WRITE).toBe("api_keys:manage");
  expect(TENANT_PERMISSIONS.API_KEYS_MANAGE).toBe("api_keys:manage");
  expect(TENANT_PERMISSIONS.WEBHOOKS_READ).toBe("webhooks:read");
  expect(TENANT_PERMISSIONS.WEBHOOKS_WRITE).toBe("webhooks:manage");
  expect(TENANT_PERMISSIONS.WEBHOOKS_MANAGE).toBe("webhooks:manage");
});

it("gates API key creation and per-row rotate/revoke controls on RBAC, PBAC, and row flags", () => {
  const renderKeys = (canRotate: boolean, canRevoke: boolean) => {
    const client = new QueryClient();
    client.setQueryData(developerKeys.apiKeys("tenant-1"), {
      items: [
        {
          id: "key-1",
          name: "CI Key",
          prefix: "pk_live_1234",
          scopes: ["members:read"],
          rateLimitPerMin: 60,
          allowedIps: null,
          lastUsedAt: null,
          expiresAt: null,
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
          canRotate,
          canRevoke,
        },
      ],
      total: 1,
    });
    return renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <ApiKeysCard />
      </QueryClientProvider>,
    );
  };

  const full = renderKeys(true, true);
  expect(full).toContain("Generate New Key");
  expect(full).toContain("CI Key");
  expect(full).toContain('<span class="sr-only">Actions</span>');

  const readOnlyRow = renderKeys(false, false);
  expect(readOnlyRow).toContain("CI Key");
  expect(readOnlyRow).not.toContain('<span class="sr-only">Actions</span>');

  vi.mocked(useCan).mockReturnValue(false);
  const noPolicy = renderKeys(true, true);
  expect(noPolicy).not.toContain("Generate New Key");
  expect(noPolicy).toContain("does not grant access to API keys");
});

it("gates webhook endpoint creation and management actions on RBAC and PBAC", () => {
  const renderWebhooks = () => {
    const client = new QueryClient();
    client.setQueryData(developerKeys.webhooks("tenant-1"), {
      items: [
        {
          id: "wh-1",
          url: "https://example.test/hook",
          description: "Main",
          events: ["*"],
          status: "ACTIVE",
          failureCount: 0,
          disabledReason: null,
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
          canUpdate: false,
          canDelete: false,
          canManage: false,
        },
      ],
      total: 1,
    });
    return renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <WebhooksCard />
      </QueryClientProvider>,
    );
  };

  expect(renderWebhooks()).toContain("Add Endpoint");

  vi.mocked(usePermission).mockImplementation((perm) => perm === TENANT_PERMISSIONS.WEBHOOKS_READ);
  expect(renderWebhooks()).not.toContain("Add Endpoint");

  vi.mocked(useCan).mockReturnValue(false);
  expect(renderWebhooks()).toContain("does not grant access to webhook endpoints");
});
