import { QueryClient, useMutation, useQueryClient } from "@tanstack/react-query";
import { beforeEach, expect, it, vi } from "vitest";

import { tenantKeys } from "@/features/tenants";

import {
  useRemoveTenantGroupMember,
  useUnbindTenantGroupPolicy,
  useUnbindTenantGroupRole,
} from "./queries";

vi.mock("client-only", () => ({}));
vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useMutation: vi.fn(() => ({})),
  useQueryClient: vi.fn(),
}));
beforeEach(() => vi.clearAllMocks());

it.each([useUnbindTenantGroupRole, useRemoveTenantGroupMember, useUnbindTenantGroupPolicy])(
  "refreshes ID and slug permission queries for the affected tenant only (%s)",
  async (hook) => {
    const client = new QueryClient();
    vi.mocked(useQueryClient).mockReturnValue(client);
    client.setQueryData(tenantKeys.context("tenant-a"), { tenant: { id: "tenant-a" } });
    client.setQueryData(tenantKeys.context("workspace-a"), { tenant: { id: "tenant-a" } });
    client.setQueryData(tenantKeys.context("tenant-b"), { tenant: { id: "tenant-b" } });
    hook("tenant-a");
    const options = vi.mocked(useMutation).mock.calls[0]?.[0];
    const onSuccess = options?.onSuccess as
      ((data: unknown, variables: { groupId: string }) => void) | undefined;
    expect(onSuccess).toBeTypeOf("function");
    onSuccess?.({}, { groupId: "group-a" });
    expect(client.getQueryState(tenantKeys.context("tenant-a"))?.isInvalidated).toBe(true);
    expect(client.getQueryState(tenantKeys.context("workspace-a"))?.isInvalidated).toBe(true);
    expect(client.getQueryState(tenantKeys.context("tenant-b"))?.isInvalidated).toBe(false);
    client.clear();
  },
);
