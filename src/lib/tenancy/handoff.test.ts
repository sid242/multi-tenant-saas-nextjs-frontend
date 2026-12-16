// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { switchWorkspaceOrHandoff } from "./handoff";

describe("switchWorkspaceOrHandoff", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_APP_BASE_DOMAIN = "app.example.com";
    document.cookie = "ctx_slug=; max-age=0; path=/";
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("navigates locally and sets ctx_slug for same-host path mode workspace", async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const onLocalNavigate = vi.fn();

    await switchWorkspaceOrHandoff({
      tenant: {
        id: "t-1",
        slug: "kd-hospital",
        canonicalBase: "https://app.example.com/w/kd-hospital",
      },
      currentHost: "app.example.com",
      onLocalNavigate,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onLocalNavigate).toHaveBeenCalledWith("/w/kd-hospital/dashboard");
    expect(document.cookie).toContain("ctx_slug=kd-hospital");
  });

  it("navigates locally for path mode workspace when running on localhost or IP platform host", async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const onLocalNavigate = vi.fn();

    await switchWorkspaceOrHandoff({
      tenant: {
        id: "t-2",
        slug: "umang-dental-clinic",
        canonicalBase: "https://stage.example.com/w/umang-dental-clinic",
      },
      currentHost: "localhost:3001",
      onLocalNavigate,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onLocalNavigate).toHaveBeenCalledWith("/w/umang-dental-clinic/dashboard");
    expect(document.cookie).toContain("ctx_slug=umang-dental-clinic");
  });

  it("triggers session handoff when switching to a cross-host subdomain workspace", async () => {
    const assignMock = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign: assignMock, host: "app.example.com" });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        handoffUrl:
          "https://kd-hospital.app.example.com/api/auth/handoff?code=abc&next=%2Fdashboard",
      }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const onLocalNavigate = vi.fn();

    await switchWorkspaceOrHandoff({
      tenant: {
        id: "t-1",
        slug: "kd-hospital",
        canonicalBase: "https://kd-hospital.app.example.com",
      },
      currentHost: "app.example.com",
      onLocalNavigate,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/handoff-start",
      expect.objectContaining({ method: "POST" }),
    );
    expect(assignMock).toHaveBeenCalledWith(
      "https://kd-hospital.app.example.com/api/auth/handoff?code=abc&next=%2Fdashboard",
    );
    expect(onLocalNavigate).not.toHaveBeenCalled();
  });

  it("triggers session handoff when switching from subdomain host back to a path-mode workspace", async () => {
    const assignMock = vi.fn();
    vi.stubGlobal("location", {
      ...window.location,
      assign: assignMock,
      host: "kd-hospital.app.example.com",
    });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        handoffUrl:
          "https://app.example.com/api/auth/handoff?code=xyz&next=%2Fw%2Fumang-dental-clinic%2Fdashboard",
      }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const onLocalNavigate = vi.fn();

    await switchWorkspaceOrHandoff({
      tenant: {
        id: "t-2",
        slug: "umang-dental-clinic",
        canonicalBase: "https://app.example.com/w/umang-dental-clinic",
      },
      currentHost: "kd-hospital.app.example.com",
      onLocalNavigate,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(assignMock).toHaveBeenCalledWith(
      "https://app.example.com/api/auth/handoff?code=xyz&next=%2Fw%2Fumang-dental-clinic%2Fdashboard",
    );
    expect(onLocalNavigate).not.toHaveBeenCalled();
  });
});
