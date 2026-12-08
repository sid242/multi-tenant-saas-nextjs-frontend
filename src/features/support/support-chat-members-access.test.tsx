import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import { OnboardingChecklistCard, onboardingKeys } from "@/features/onboarding";
import { TeamMembersList } from "@/features/tenants";
import { capabilitiesQueryKey, useCan, usePermission } from "@/lib/auth/capabilities";

import { SupportTicketsCard } from "./components/support-tickets-card";
import { supportKeys } from "./queries";

vi.mock("@/lib/auth/capabilities", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/capabilities")>()),
  useCan: vi.fn(),
  usePermission: vi.fn(),
}));
vi.mock("@/lib/tenancy/use-tenant-href", () => ({
  useTenantHref: () => (path: string) => `/w/acme${path}`,
}));
vi.mock("@/features/tenants", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/tenants")>();
  return {
    ...actual,
    useActiveTenant: () => ({ activeTenantId: "tenant-1" }),
  };
});

beforeEach(() => {
  vi.mocked(useCan).mockReturnValue(true);
  vi.mocked(usePermission).mockReturnValue(true);
});

it("gates support ticket creation on support-tickets create policy + RBAC", () => {
  const client = new QueryClient();
  client.setQueryData(supportKeys.tickets("tenant-1"), []);
  const renderCard = () =>
    renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <SupportTicketsCard />
      </QueryClientProvider>,
    );

  expect(renderCard()).toContain(" New Ticket</button>");
  vi.mocked(useCan).mockImplementation(
    (res, act) => !(res === "support-tickets" && act === "create"),
  );
  expect(renderCard()).not.toContain(" New Ticket</button>");
});

it("gates onboarding checklist visibility and step updates on onboarding PBAC + RBAC", () => {
  const client = new QueryClient();
  const capabilities = {
    tenantId: "tenant-1",
    memberId: "member-1",
    roles: [],
    permissions: ["members:read"],
    pbac: { members: { read: true } },
  };
  client.setQueryData(capabilitiesQueryKey("tenant-1"), capabilities);
  client.setQueryData(onboardingKeys.overview("tenant-1"), {
    steps: [
      {
        key: "invite_members",
        title: "Invite team",
        description: "Add teammates",
        status: "PENDING",
        autoDetected: false,
        href: "/team",
        actionPath: "/team",
        estimatedMinutes: 3,
      },
    ],
    progressPercent: 0,
    completedCount: 0,
    totalCount: 1,
    isComplete: false,
    isDismissed: false,
  });
  const renderOnboarding = () =>
    renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <OnboardingChecklistCard />
      </QueryClientProvider>,
    );

  expect(renderOnboarding()).toContain("Skip");
  expect(renderOnboarding()).toContain('href="/w/acme/team"');
  expect(renderOnboarding()).toContain("About 3 min");
  client.setQueryData(capabilitiesQueryKey("tenant-1"), { ...capabilities, permissions: [] });
  expect(renderOnboarding()).not.toContain('href="/w/acme/team"');
  vi.mocked(useCan).mockImplementation((res, act) => !(res === "onboarding" && act === "update"));
  expect(renderOnboarding()).not.toContain("Skip");
  vi.mocked(useCan).mockReturnValue(false);
  expect(renderOnboarding()).toBe("");
});

it("disables row role select when member row canAssignRole flag is false", () => {
  const html = renderToStaticMarkup(
    <TeamMembersList
      members={[
        {
          id: "m-1",
          userId: "u-1",
          name: "Alice",
          email: "alice@example.test",
          status: "ACTIVE",
          role: "MEMBER",
          canAssignRole: false,
          canDelete: false,
        } as never,
      ]}
      searchQuery=""
      onSearchChange={() => undefined}
      onRoleChange={() => undefined}
      onRemoveMember={() => undefined}
      canManageRoles
      canRemoveMembers
    />,
  );
  expect(html).toContain("Alice");
  expect(html).toContain("disabled");
  expect(html).not.toContain("Actions for Alice");
});
