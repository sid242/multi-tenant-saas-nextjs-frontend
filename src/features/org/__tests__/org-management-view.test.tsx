import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { usePermission } from "@/lib/auth/capabilities";

import { OrgManagementView } from "../components/org-management-view";

vi.mock("@/lib/auth/capabilities", () => ({
  usePermission: vi.fn(),
  useCan: vi.fn(() => true),
}));

vi.mock("@/components/auth/can", () => ({
  Can: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock("@/lib/tenancy", () => ({
  useTenantUrl: () => ({ slug: "kd-hospital" }),
}));

vi.mock(import("@/lib/hooks"), async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useDebouncedValue: <T,>(v: T) => v,
    usePersistedTab: <T extends string>({
      defaultTab,
      allowedTabs,
    }: {
      defaultTab: T;
      allowedTabs: readonly T[];
    }) => [allowedTabs[0] ?? defaultTab, vi.fn()] as const,
  };
});

vi.mock("../queries", () => ({
  useDepartmentPage: () => ({ data: { items: [], total: 0 }, isLoading: false, isError: false }),
  useShiftPage: () => ({ data: { items: [], total: 0 }, isLoading: false, isError: false }),
  useDepartments: () => ({ data: [] }),
  useShifts: () => ({ data: [] }),
  useOrgSummary: () => ({ data: null }),
  useCreateDepartment: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateDepartment: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteDepartment: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useCreateShift: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateShift: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteShift: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock("@/features/assignments", () => ({
  RecordAssignmentsPanel: () => <p>Record assignments</p>,
}));
vi.mock("../components/member-scopes-panel", () => ({
  MemberScopesPanel: () => <p>Scopes panel</p>,
}));
vi.mock("../components/tenant-geo-access-panel", () => ({
  TenantGeoAccessPanel: () => <p>Geo panel</p>,
}));

describe("OrgManagementView permission-based tabs", () => {
  it("shows only Departments tab when user has departments:read only", () => {
    vi.mocked(usePermission).mockImplementation(
      (perm) => perm === TENANT_PERMISSIONS.DEPARTMENTS_READ,
    );
    const html = renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <OrgManagementView />
      </QueryClientProvider>,
    );
    expect(html).toContain("Departments (0)");
    expect(html).not.toContain("Shifts (0)");
    expect(html).not.toContain("Member Scopes");
    expect(html).not.toContain("Workspace Geo Access");
    expect(html).not.toContain("Record assignments");
  });

  it("shows Shifts tab cleanly when user has shifts:read only", () => {
    vi.mocked(usePermission).mockImplementation((perm) => perm === TENANT_PERMISSIONS.SHIFTS_READ);
    const html = renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <OrgManagementView />
      </QueryClientProvider>,
    );
    expect(html).toContain("Shifts (0)");
    expect(html).not.toContain("Departments (0)");
    expect(html).not.toContain("Member Scopes");
  });
});
