// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import TenantNotFound from "@/app/(app)/w/[tenantSlug]/not-found";
import PlatformNotFound from "@/app/platform/not-found";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("next/navigation", () => ({
  useParams: () => ({ tenantSlug: "kd-hospital" }),
}));

describe("Scoped not-found routes (TEN-002 / PLT-004)", () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  it("links back to workspace dashboard or platform dashboard instead of root marketing home", async () => {
    const root = createRoot(container);
    await act(async () => {
      root.render(createElement(TenantNotFound));
    });
    const tenantLink = container.querySelector("a");
    expect(tenantLink?.getAttribute("href")).toBe("/w/kd-hospital/dashboard");

    await act(async () => {
      root.render(createElement(PlatformNotFound));
    });
    const platformLink = container.querySelector("a");
    expect(platformLink?.getAttribute("href")).toBe("/platform/dashboard");
    await act(async () => root.unmount());
  });
});
