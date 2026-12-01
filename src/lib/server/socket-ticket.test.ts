import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";

import { backendFetch } from "./backend";
import { requestSocketTicket } from "./socket-ticket";

vi.mock("server-only", () => ({}));
vi.mock("./backend", () => ({ backendFetch: vi.fn() }));
vi.mock("./tenant-context", () => ({
  tenantIdentifierFromRequest: vi.fn(async () => "workspace"),
}));
vi.mock("./socket-url", () => ({ resolveClientSocketUrl: vi.fn(() => "http://localhost:3009") }));
beforeEach(() => vi.resetAllMocks());

it("exposes only the backend socket ticket and keeps the API credential server-side", async () => {
  vi.mocked(backendFetch).mockResolvedValue(
    new Response(JSON.stringify({ data: { token: "socket-only-ticket" } })),
  );
  const response = await requestSocketTicket(
    new NextRequest("http://localhost/api/auth/socket-token"),
    "private-api-credential",
    "tenant",
  );
  expect(await response.json()).toMatchObject({ token: "socket-only-ticket" });
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(backendFetch).toHaveBeenCalledWith(
    "/auth/socket-ticket",
    expect.objectContaining({
      token: "private-api-credential",
      json: { scope: "tenant", workspaceSlug: "workspace" },
    }),
  );
});

it("fails closed when ticket issuance is unavailable without returning the API credential", async () => {
  vi.mocked(backendFetch).mockResolvedValue(new Response("Not found", { status: 404 }));
  const response = await requestSocketTicket(
    new NextRequest("http://localhost/"),
    "private-api-credential",
    "platform",
  );
  expect(response.status).toBe(503);
  expect(await response.text()).not.toContain("private-api-credential");
});

it("preserves rate limiting and retry guidance without exposing the credential", async () => {
  vi.mocked(backendFetch).mockResolvedValue(
    new Response(null, {
      status: 429,
      headers: { "Retry-After": "60" },
    }),
  );
  const response = await requestSocketTicket(
    new NextRequest("http://localhost/api/auth/socket-token"),
    "private-api-credential",
    "tenant",
  );
  expect(response.status).toBe(429);
  expect(response.headers.get("Retry-After")).toBe("60");
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(await response.json()).toMatchObject({ error: { code: "RATE_LIMITED" } });
});
