import { describe, expect, it, vi } from "vitest";

import { http } from "@/lib/api/http";

import { getLeads } from "./api";

vi.mock("@/lib/api/http", () => ({
  api: {},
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
});
