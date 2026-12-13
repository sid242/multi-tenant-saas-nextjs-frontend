import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import { WorkspaceDataCard } from "./workspace-data-card";

const { state } = vi.hoisted(() => ({ state: { roles: [] as string[] } }));
vi.mock("@/features/tenants", () => ({
  useActiveTenant: () => ({
    activeTenant: { id: "tenant-a", slug: "workspace-a", name: "Workspace A" },
  }),
  useTenantContext: () => ({
    data: { membership: { roles: state.roles }, permissions: ["*", "tenants:close"] },
  }),
}));
vi.mock("../queries", () => ({
  useTenantDataExports: () => ({ data: [], isLoading: false, refetch: vi.fn() }),
  useRequestTenantDataExport: () => ({ mutate: vi.fn(), isPending: false }),
  useTenantClosureStatus: () => ({ data: { isClosed: false }, isLoading: false }),
  useRequestTenantClosure: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useCancelTenantClosure: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock("./export-history", () => ({ ExportHistory: () => null }));

it.each(["ADMIN", "MEMBER", "SUPPORT_STAFF"])(
  "hides workspace closure from %s despite a cached closure grant",
  (role) => {
    state.roles = [role];
    expect(renderToStaticMarkup(createElement(WorkspaceDataCard))).not.toContain("Close Workspace");
  },
);

it("shows workspace closure to an Owner", () => {
  state.roles = ["OWNER"];
  expect(renderToStaticMarkup(createElement(WorkspaceDataCard))).toContain("Close Workspace");
});
