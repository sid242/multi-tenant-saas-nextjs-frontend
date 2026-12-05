import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import { tenantSsoConfigSchema } from "../schemas";
import { SsoIdentityPolicySettings } from "./sso-identity-policy-settings";

const access = vi.hoisted(() => ({ permitted: true }));
vi.mock("@/features/tenants", () => ({
  TenantPermissionGate: ({ children }: { children: ReactNode }) =>
    access.permitted ? children : null,
}));
vi.mock("../queries", () => ({
  useUpdateTenantSsoConfig: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

const config = tenantSsoConfigSchema.parse({
  tenantId: "11111111-1111-4111-8111-111111111111",
  providerType: "OIDC",
  idpEntityId: "https://idp.example.org/realm/",
  trustUnverifiedEmail: true,
});
beforeEach(() => {
  access.permitted = true;
});

it("preserves the exact issuer and makes the audited verification exception visible", () => {
  const html = renderToStaticMarkup(<SsoIdentityPolicySettings config={config} />);
  expect(html).toContain('value="https://idp.example.org/realm/"');
  expect(html).toContain('data-state="checked"');
  expect(html).toContain("Changes are audited");
  expect(html).toContain("Save identity policy");
});
it("hides issuer and trust policy controls without tenant-update permission", () => {
  access.permitted = false;
  expect(renderToStaticMarkup(<SsoIdentityPolicySettings config={config} />)).toBe("");
});
