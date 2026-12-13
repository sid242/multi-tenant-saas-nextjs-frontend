import { revalidateTag } from "next/cache";
import { beforeEach, expect, it, vi } from "vitest";

import { POST } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/lib/server/env", () => ({
  getEnv: () => ({ BFF_SHARED_SECRET: "fixture-shared-secret" }),
}));
beforeEach(() => vi.clearAllMocks());

it("expires editorial caches immediately after authenticated server revalidation", async () => {
  const response = await POST(
    new Request("http://localhost/api/revalidate", {
      method: "POST",
      headers: { "x-bff-secret": "fixture-shared-secret" },
      body: JSON.stringify({ tags: ["blog"] }),
    }),
  );
  expect(response.status).toBe(200);
  expect(revalidateTag).toHaveBeenCalledWith("blog", { expire: 0 });
});

it("rejects unauthenticated cache invalidation", async () => {
  const response = await POST(
    new Request("http://localhost/api/revalidate", {
      method: "POST",
      body: JSON.stringify({ tags: ["blog"] }),
    }),
  );
  expect(response.status).toBe(401);
  expect(revalidateTag).not.toHaveBeenCalled();
});
