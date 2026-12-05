import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import { SsoDomainSettings } from "./sso-domain-settings";

const state = vi.hoisted(() => ({ permitted: true, verified: false }));
vi.mock("@/features/tenants", () => ({
  TenantPermissionGate: ({ children }: { children: ReactNode }) =>
    state.permitted ? children : null,
}));
vi.mock("../domain-queries", () => ({
  useSsoDomains: () => ({
    data: [
      {
        id: "domain",
        domain: "example.org",
        verifiedAt: state.verified ? "2026-11-30T00:00:00.000Z" : null,
        verificationToken: "foundation-sso=challenge",
      },
    ],
  }),
  useSsoDomainMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
beforeEach(() => {
  state.permitted = true;
  state.verified = false;
});

it("shows the exact DNS challenge and verification action for an unverified domain", () => {
  const html = renderToStaticMarkup(<SsoDomainSettings tenantId="tenant" />);
  expect(html).toContain("_foundation-sso.example.org");
  expect(html).toContain("foundation-sso=challenge");
  expect(html).toContain("Verify example.org");
});
it("shows verified status without exposing a stale DNS challenge", () => {
  state.verified = true;
  const html = renderToStaticMarkup(<SsoDomainSettings tenantId="tenant" />);
  expect(html).toContain("Verified");
  expect(html).not.toContain("foundation-sso=challenge");
});
it("does not mount sensitive domain settings without tenant-update permission", () => {
  state.permitted = false;
  expect(renderToStaticMarkup(<SsoDomainSettings tenantId="tenant" />)).toBe("");
});
