import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clientCookie, clientSessionStorage, clientStorage, resolveStorageUrl } from "./index";

describe("clientStorage in Node / SSR environment", () => {
  it("returns safe defaults when window is undefined", () => {
    expect(clientStorage.getItem("test")).toBeNull();
    expect(clientStorage.setItem("test", "val")).toBe(false);
    expect(clientStorage.getJSON("test", { default: true })).toEqual({ default: true });
    expect(clientStorage.removeItem("test")).toBe(false);
    expect(clientStorage.clear()).toBe(false);
    expect(clientSessionStorage.getItem("test")).toBeNull();
    expect(clientSessionStorage.setItem("test", "val")).toBe(false);
    expect(clientSessionStorage.getJSON("test", { default: true })).toEqual({ default: true });
    expect(clientSessionStorage.removeItem("test")).toBe(false);
    expect(clientSessionStorage.clear()).toBe(false);
  });

  it("returns safe defaults for cookies when document is undefined", () => {
    expect(clientCookie.get("test")).toBeNull();
    expect(() => clientCookie.set("test", "val")).not.toThrow();
    expect(() => clientCookie.remove("test")).not.toThrow();
  });
});

describe("clientStorage in Browser environment", () => {
  let mockStore: Record<string, string> = {};
  let mockCookies: string[] = [];

  beforeEach(() => {
    mockStore = {};
    mockCookies = [];

    const createMemoryStorage = () => {
      let store: Record<string, string> = {};
      return {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => {
          store[k] = String(v);
        },
        removeItem: (k: string) => {
          delete store[k];
        },
        clear: () => {
          store = {};
        },
      };
    };

    (globalThis as unknown as { window: unknown }).window = {
      localStorage: createMemoryStorage(),
      sessionStorage: createMemoryStorage(),
    };

    // Mock document.cookie
    Object.defineProperty(globalThis, "document", {
      writable: true,
      configurable: true,
      value: {
        get cookie() {
          return mockCookies.join("; ");
        },
        set cookie(val: string) {
          const parts = val.split(";")[0]?.trim();
          if (parts) {
            const [k, v] = parts.split("=");
            if (val.includes("max-age=0")) {
              mockCookies = mockCookies.filter((c) => !c.startsWith(`${k}=`));
            } else {
              mockCookies = mockCookies.filter((c) => !c.startsWith(`${k}=`));
              mockCookies.push(`${k}=${v}`);
            }
          }
        },
      },
    });
  });

  afterEach(() => {
    delete (globalThis as Record<string, unknown>).window;
    delete (globalThis as Record<string, unknown>).document;
  });

  it("sets, gets, and removes string items safely", () => {
    expect(clientStorage.getItem("test-key")).toBeNull();
    clientStorage.setItem("test-key", "hello-world");
    expect(clientStorage.getItem("test-key")).toBe("hello-world");
    clientStorage.removeItem("test-key");
    expect(clientStorage.getItem("test-key")).toBeNull();
  });

  it("handles JSON serialization and deserialization with fallbacks", () => {
    const payload = { userId: "usr-1", roles: ["ADMIN"] };
    clientStorage.setJSON("user-meta", payload);
    expect(clientStorage.getJSON("user-meta")).toEqual(payload);

    // Invalid JSON fallback
    window.localStorage.setItem("corrupt-key", "{ invalid json");
    expect(clientStorage.getJSON("corrupt-key", { default: true })).toEqual({ default: true });
  });

  it("sets, gets, and removes sessionStorage items safely", () => {
    expect(clientSessionStorage.getItem("sess-key")).toBeNull();
    expect(clientSessionStorage.setJSON("sess-key", { tab: "templates" })).toBe(true);
    expect(clientSessionStorage.getJSON("sess-key")).toEqual({ tab: "templates" });
    expect(clientSessionStorage.removeItem("sess-key")).toBe(true);
    expect(clientSessionStorage.getItem("sess-key")).toBeNull();
  });

  it("clears all storage keys", () => {
    clientStorage.setItem("k1", "v1");
    clientStorage.setItem("k2", "v2");
    clientStorage.clear();
    expect(clientStorage.getItem("k1")).toBeNull();
    expect(clientStorage.getItem("k2")).toBeNull();
  });

  it("sets, gets, and removes cookies safely", () => {
    clientCookie.set("session_test", "xyz-token");
    expect(clientCookie.get("session_test")).toBe("xyz-token");
    clientCookie.remove("session_test");
    expect(clientCookie.get("session_test")).toBeNull();
  });
});

describe("resolveStorageUrl", () => {
  it("uses the supplied storage URL directly in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    try {
      const url = "http://localhost:9000/app-uploads-local/file.pdf";
      expect(resolveStorageUrl(url)).toBe(url);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("encodes LAN and local hosts into the storage route path", () => {
    const url = "http://192.168.1.25:9000/app-uploads-local/file.pdf?sig=abc";
    expect(resolveStorageUrl(url)).toBe(
      "/api/storage/192.168.1.25%3A9000/app-uploads-local/file.pdf?sig=abc",
    );
  });

  it("handles localhost:9000 storage URLs", () => {
    const url = "http://localhost:9000/app-uploads-local/file.pdf";
    expect(resolveStorageUrl(url)).toBe("/api/storage/localhost%3A9000/app-uploads-local/file.pdf");
  });

  it("leaves external URLs and existing /api/storage URLs unchanged", () => {
    expect(resolveStorageUrl("/api/storage/file.pdf")).toBe("/api/storage/file.pdf");
    expect(resolveStorageUrl("https://s3.amazonaws.com/bucket/file.pdf")).toBe(
      "https://s3.amazonaws.com/bucket/file.pdf",
    );
    expect(resolveStorageUrl(null)).toBe("");
  });
});
