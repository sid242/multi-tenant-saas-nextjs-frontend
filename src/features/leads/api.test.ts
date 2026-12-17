import { describe, expect, it, vi } from "vitest";

import { api, http } from "@/lib/api/http";

import { getLeadOrgOptions, getLeads, getLeadSummary } from "./api";

vi.mock("@/lib/api/http", () => ({
  api: { get: vi.fn() },
  http: { get: vi.fn() },
}));

describe("getLeads", () => {
  it("preserves pagination metadata from the backend response envelope", async () => {
    const items = [{ id: "lead-21" }];
    vi.mocked(http.get).mockResolvedValueOnce({
      data: { success: true, data: items, meta: { total: 21, page: 2, limit: 20 } },
    });

    const signal = new AbortController().signal;
    const page = await getLeads({ status: "new", page: 2, limit: 20 }, signal);

    expect(http.get).toHaveBeenCalledWith("/leads?status=new&page=2&limit=20", { signal });
    expect(page).toEqual({ items, total: 21, page: 2, limit: 20 });
  });

  it("keeps an empty last page navigable using the total from the API", async () => {
    vi.mocked(http.get).mockResolvedValueOnce({
      data: { success: true, data: [], meta: { total: 20, page: 2, limit: 20 } },
    });

    expect(await getLeads({ page: 2, limit: 20 })).toEqual({
      items: [],
      total: 20,
      page: 2,
      limit: 20,
    });
  });

  it("forwards synced org and geo hierarchy filters cleanly", async () => {
    vi.mocked(http.get).mockResolvedValueOnce({
      data: { success: true, data: [], meta: { total: 0, page: 1, limit: 20 } },
    });

    await getLeads({
      departmentScopeId: "11111111-1111-4111-8111-111111111111",
      shiftId: "22222222-2222-4222-8222-222222222222",
      stateGeoId: 24,
      districtGeoId: 474,
    });

    expect(http.get).toHaveBeenCalledWith(
      "/leads?departmentScopeId=11111111-1111-4111-8111-111111111111&shiftId=22222222-2222-4222-8222-222222222222&stateGeoId=24&districtGeoId=474",
      { signal: undefined },
    );
  });

  it("loads org options for departments and shifts", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      departments: [{ id: "d1", name: "Cardiology", code: "CARD" }],
      shifts: [
        { id: "s1", name: "Morning", startTime: "08:00", endTime: "16:00", timezone: "UTC" },
      ],
    });

    const res = await getLeadOrgOptions();
    expect(api.get).toHaveBeenCalledWith("/leads/org-options", { signal: undefined });
    expect(res.departments).toHaveLength(1);
    expect(res.shifts).toHaveLength(1);
  });

  it("TEN-019: forwards all active filters to /leads/summary", async () => {
    vi.mocked(api.get).mockResolvedValueOnce([
      { status: "new", currency: "INR", count: 1, valueMinor: 50000 },
      { status: "qualified", currency: "INR", count: 1, valueMinor: 75000 },
    ]);

    const summary = await getLeadSummary({
      search: "acme",
      status: "qualified",
      departmentScopeId: "11111111-1111-4111-8111-111111111111",
      stateGeoId: 24,
    });

    expect(api.get).toHaveBeenCalledWith(
      "/leads/summary?search=acme&status=qualified&departmentScopeId=11111111-1111-4111-8111-111111111111&stateGeoId=24",
      { signal: undefined },
    );
    expect(summary).toHaveLength(2);
    expect(summary[0]?.count).toBe(1);
  });
});
