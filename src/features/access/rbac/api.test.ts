import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTenantRole, deleteTenantRole, getTenantRoles } from "./api";

const httpMocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("@/lib/api/http", () => ({
  api: httpMocks,
  http: httpMocks,
}));

describe("rbac api (TEN-007)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getTenantRoles propagates errors instead of falling back to DEFAULT_ROLES", async () => {
    httpMocks.get.mockRejectedValueOnce(new Error("Request timed out"));
    await expect(getTenantRoles("tenant-1")).rejects.toThrow("Request timed out");

    httpMocks.get.mockResolvedValueOnce([
      { id: "r1", name: "Owner", permissions: ["*"], isSystem: true },
      { id: "r2", name: "QA Test Role Edited", permissions: ["leads:read"], isSystem: false },
    ]);
    const roles = await getTenantRoles("tenant-1");
    expect(roles).toHaveLength(2);
    expect(roles[1]?.name).toBe("QA Test Role Edited");
  });

  it("createTenantRole and deleteTenantRole propagate API errors instead of swallowing them", async () => {
    httpMocks.post.mockRejectedValueOnce(new Error("Duplicate role"));
    await expect(
      createTenantRole("tenant-1", {
        name: "QA Role",
        description: "desc",
        permissions: ["leads:read"],
      }),
    ).rejects.toThrow("Duplicate role");

    httpMocks.delete.mockRejectedValueOnce(new Error("Forbidden"));
    await expect(deleteTenantRole("tenant-1", "r2")).rejects.toThrow("Forbidden");
  });
});
