import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";

import { ACCESS_COOKIE } from "@/lib/auth/constants";
import { backendFetch } from "@/lib/server/backend";

import { POST } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/backend", () => ({ backendFetch: vi.fn() }));
beforeEach(() => vi.resetAllMocks());

it("uses the backend JSON contract for verification", async () => {
  vi.mocked(backendFetch).mockResolvedValueOnce(Response.json({ data: { recoveryCodes: [] } }));
  const body = { code: "123456" };
  const res = await POST(
    new NextRequest("http://localhost:3001/api/auth/2fa/recovery-codes/regenerate", {
      method: "POST",
      headers: { cookie: `${ACCESS_COOKIE}=user-token` },
      body: JSON.stringify(body),
    }),
  );
  expect(res.status).toBe(200);
  expect(backendFetch).toHaveBeenCalledWith(
    "/auth/2fa/recovery-codes/regenerate",
    expect.objectContaining({ token: "user-token", json: body }),
  );
  expect(vi.mocked(backendFetch).mock.calls[0]?.[1]).not.toHaveProperty("body");
});

it("rejects unauthenticated requests before forwarding verification", async () => {
  const res = await POST(
    new NextRequest("http://localhost:3001/api/auth/2fa/recovery-codes/regenerate", {
      method: "POST",
      body: "{}",
    }),
  );
  expect(res.status).toBe(401);
  expect(backendFetch).not.toHaveBeenCalled();
});
