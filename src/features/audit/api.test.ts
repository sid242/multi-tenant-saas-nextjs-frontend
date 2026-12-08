import { afterEach, describe, expect, it, vi } from "vitest";

import { api } from "@/lib/api/http";

import { exportTenantAuditLogs, getTenantAuditLogs } from "./api";

vi.mock("@/lib/api/http", () => ({ api: { get: vi.fn() } }));
afterEach(() => vi.unstubAllGlobals());
describe("Audit route contract", () => {
  it("sends a single query delimiter so server-side filters and pagination are applied", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ items: [], total: 0, page: 2, limit: 20 });
    const signal = new AbortController().signal;
    await getTenantAuditLogs("workspace", { page: 2, limit: 20, result: "DENIED" }, signal);
    expect(api.get).toHaveBeenCalledWith("/tenants/workspace/audit?page=2&limit=20&result=DENIED", {
      signal,
    });
  });
  it("streams the server-filtered export from the owning workspace", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        new Response("timestamp,action\n", { headers: { "Content-Type": "text/csv" } }),
      );
    vi.stubGlobal("fetch", fetch);
    const blob = await exportTenantAuditLogs("workspace", { result: "SUCCESS" });
    expect(fetch).toHaveBeenCalledWith(
      "/api/proxy/tenants/workspace/audit/export?result=SUCCESS&format=csv",
      { method: "GET", headers: { Accept: "text/csv" } },
    );
    expect(await blob.text()).toBe("timestamp,action\n");
  });
});
