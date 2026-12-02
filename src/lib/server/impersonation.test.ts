import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";

import { backendFetch } from "./backend";
import { handleImpersonateRequest, handleStopImpersonateRequest } from "./impersonation";

vi.mock("server-only", () => ({}));
vi.mock("./backend", () => ({ backendFetch: vi.fn() }));

it("rejects global impersonation even with valid input", async () => {
  const response = await handleImpersonateRequest(
    new NextRequest("http://localhost/api/auth/impersonate", {
      method: "POST",
      headers: { cookie: "access_token=example", "content-type": "application/json" },
      body: JSON.stringify({
        targetUserId: "c1b0f694-5f82-4acb-9e01-8b1c37a8a703",
        reason: "Support request",
      }),
    }),
  );
  expect(response.status).toBe(403);
  expect(backendFetch).not.toHaveBeenCalled();
});

it("keeps legacy cookies when revocation fails so it can be retried", async () => {
  vi.mocked(backendFetch).mockRejectedValueOnce(new Error("unavailable"));
  const response = await handleStopImpersonateRequest(
    new NextRequest("http://localhost/api/auth/stop-impersonate", {
      method: "POST",
      headers: { cookie: "access_token=example; impersonator_token=old" },
    }),
  );
  expect(response.status).toBe(503);
  expect(response.headers.get("set-cookie")).toBeNull();
});
