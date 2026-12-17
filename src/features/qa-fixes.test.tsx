// @vitest-environment jsdom
import { act, createElement } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GroupsTable } from "@/features/access/user-groups";
import { useServerSentEvents } from "@/lib/hooks/use-sse";
import { clearResolveCache, resolveTenantBySlug } from "@/lib/tenancy/resolve";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  useParams: () => ({ tenantSlug: "kd-hospital" }),
  usePathname: () => "/w/kd-hospital/leads/lead-1",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const backendMocks = vi.hoisted(() => ({
  backendFetch: vi.fn(),
}));

vi.mock("@/lib/server/backend", () => backendMocks);

describe("QA Critical & High Frontend Fixes", () => {
  let qc: QueryClient;
  let container: HTMLDivElement;

  beforeEach(() => {
    qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    container = document.createElement("div");
    document.body.appendChild(container);
    vi.clearAllMocks();
    clearResolveCache();
  });

  afterEach(() => {
    container.remove();
    qc.clear();
    vi.useRealTimers();
  });

  it("TEN-037: resolveTenantBySlug does not cache transient 5xx or network failures as not-found", async () => {
    backendMocks.backendFetch.mockRejectedValueOnce(new Error("Upstream timeout"));
    expect(await resolveTenantBySlug("kd-hospital")).toBeNull();

    backendMocks.backendFetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            kind: "tenant",
            tenantId: "t-1",
            slug: "kd-hospital",
            name: "KD Hospital",
            status: "ACTIVE",
          },
        }),
        { status: 200 },
      ),
    );
    const resolved = await resolveTenantBySlug("kd-hospital");
    expect(resolved?.kind).toBe("tenant");
    expect(resolved?.slug).toBe("kd-hospital");
    expect(backendMocks.backendFetch).toHaveBeenCalledTimes(2);

    clearResolveCache();
    backendMocks.backendFetch.mockResolvedValueOnce(new Response("Not Found", { status: 404 }));
    expect(await resolveTenantBySlug("missing-org")).toBeNull();
    expect(await resolveTenantBySlug("missing-org")).toBeNull();
    expect(backendMocks.backendFetch).toHaveBeenCalledTimes(3);
  });

  it("TEN-004: useServerSentEvents does not reconnect when inline listener objects re-render", async () => {
    const connectSpy = vi.fn();
    const closeSpy = vi.fn();
    class MockEventSource {
      onopen: ((e: Event) => void) | null = null;
      onerror: ((e: Event) => void) | null = null;
      onmessage: ((e: MessageEvent) => void) | null = null;
      constructor(url: string) {
        connectSpy(url);
      }
      addEventListener = vi.fn();
      removeEventListener = vi.fn();
      close = closeSpy;
    }
    vi.stubGlobal("EventSource", MockEventSource);

    function Harness({ tick }: { tick: number }) {
      useServerSentEvents("/api/proxy/files/events/stream", {
        enabled: true,
        eventListeners: {
          "file:processed": () => void tick,
        },
      });
      return createElement("div", null, String(tick));
    }

    const root = createRoot(container);
    await act(async () => {
      root.render(createElement(Harness, { tick: 1 }));
    });
    await act(async () => {
      root.render(createElement(Harness, { tick: 2 }));
    });
    expect(connectSpy).toHaveBeenCalledTimes(1);
    expect(closeSpy).toHaveBeenCalledTimes(0);

    await act(async () => root.unmount());
    expect(closeSpy).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it("PLT-002: GroupsTable triggers search filter on form submit (Enter)", async () => {
    const onFiltersChange = vi.fn();
    const root = createRoot(container);
    await act(async () => {
      root.render(
        createElement(
          QueryClientProvider,
          { client: qc },
          createElement(GroupsTable, {
            groups: [],
            total: 0,
            isLoading: false,
            filters: { page: 1, limit: 20, status: "ACTIVE" },
            onFiltersChange,
          }),
        ),
      );
    });
    const form = container.querySelector("form") as HTMLFormElement;
    expect(form).toBeTruthy();
    await act(async () => {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(onFiltersChange).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      status: "ACTIVE",
      search: undefined,
    });
    await act(async () => root.unmount());
  });
});
