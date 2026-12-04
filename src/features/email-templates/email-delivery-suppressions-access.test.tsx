import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import { useCan, usePermission } from "@/lib/auth/capabilities";

import { DeliveryLogsTable } from "./components/delivery-logs-table";
import { SuppressionsTable } from "./components/suppressions-table";
import { emailTemplatesKeys } from "./keys";

vi.mock("@/lib/auth/capabilities", () => ({ useCan: vi.fn(), usePermission: vi.fn() }));
vi.mock("@/features/tenants", () => ({
  useActiveTenant: () => ({ activeTenantId: "tenant-1" }),
}));

beforeEach(() => {
  vi.mocked(useCan).mockReturnValue(true);
  vi.mocked(usePermission).mockReturnValue(true);
});

it("gates email delivery logs on email-delivery-logs read policy", () => {
  const renderLogs = () =>
    renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <DeliveryLogsTable />
      </QueryClientProvider>,
    );

  expect(renderLogs()).not.toContain("does not grant access to email delivery logs");

  vi.mocked(useCan).mockImplementation((res) => res !== "email-delivery-logs");
  expect(renderLogs()).toContain("does not grant access to email delivery logs");
});

it("gates suppression creation and per-row delete controls on RBAC, PBAC, and canDelete flag", () => {
  const renderSuppressions = (canDelete: boolean) => {
    const client = new QueryClient();
    client.setQueryData(
      emailTemplatesKeys.suppressions({ page: 1, limit: 20, search: undefined }),
      {
        suppressions: [
          {
            id: "sup-1",
            tenantId: "tenant-1",
            email: "blocked@example.test",
            reason: "MANUAL",
            details: null,
            createdAt: "2026-01-01T00:00:00Z",
            canDelete,
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
      },
    );
    return renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <SuppressionsTable />
      </QueryClientProvider>,
    );
  };

  expect(renderSuppressions(true)).toContain("Add Suppression");
  expect(renderSuppressions(true)).toContain("lucide-trash2");
  expect(renderSuppressions(false)).not.toContain("lucide-trash2");

  vi.mocked(useCan).mockImplementation(
    (res, action) => !(res === "email-suppressions" && action === "create"),
  );
  expect(renderSuppressions(false)).not.toContain("Add Suppression");
});
