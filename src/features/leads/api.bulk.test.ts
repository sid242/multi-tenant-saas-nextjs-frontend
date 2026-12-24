import { beforeEach, describe, expect, it, vi } from "vitest";

import { bulkDeleteLeads, bulkUpdateLeadStatus } from "./api";

const postMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/http", () => ({
  api: {
    get: vi.fn(),
    post: postMock,
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe("leads bulk API", () => {
  beforeEach(() => {
    postMock.mockReset();
  });

  it("posts selected lead IDs and stage to /leads/bulk/status", async () => {
    const payload = { results: [{ leadId: "lead-1", success: true }] };
    postMock.mockResolvedValueOnce(payload);

    const response = await bulkUpdateLeadStatus(["lead-1"], "qualified");

    expect(postMock).toHaveBeenCalledWith("/leads/bulk/status", {
      leadIds: ["lead-1"],
      status: "qualified",
    });
    expect(response).toEqual(payload);
  });

  it("posts selected lead IDs to /leads/bulk/delete", async () => {
    const payload = { results: [{ leadId: "lead-1", success: true }] };
    postMock.mockResolvedValueOnce(payload);

    const response = await bulkDeleteLeads(["lead-1"]);

    expect(postMock).toHaveBeenCalledWith("/leads/bulk/delete", {
      leadIds: ["lead-1"],
    });
    expect(response).toEqual(payload);
  });
});
