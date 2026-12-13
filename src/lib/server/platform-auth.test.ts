import { NextRequest, NextResponse } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";

import { PLATFORM_ENROLLMENT_COOKIE, PLATFORM_STAFF_COOKIE } from "@/lib/auth/constants";

import { backendFetch } from "./backend";
import {
  handlePlatform2FaVerifyRequest,
  handlePlatformLoginRequest,
  handlePlatformLogoutRequest,
} from "./platform-auth";

vi.mock("server-only", () => ({}));
vi.mock("./backend", () => ({ backendFetch: vi.fn() }));
beforeEach(() => vi.resetAllMocks());

it("preserves the remaining MFA cooldown and request correlation without setting a session", async () => {
  vi.mocked(backendFetch).mockResolvedValueOnce(
    new Response(
      JSON.stringify({
        error: { code: "RATE_LIMITED", message: "Too many attempts" },
        requestId: "request-123",
      }),
      { status: 429, headers: { "retry-after": "27", "x-request-id": "request-123" } },
    ),
  );
  const res = await handlePlatform2FaVerifyRequest(
    request("/api/platform/auth/2fa/verify", { challengeToken: "challenge", code: "123456" }),
  );
  expect(res.status).toBe(429);
  expect(res.headers.get("retry-after")).toBe("27");
  expect(res.headers.get("x-request-id")).toBe("request-123");
  expect(res.headers.get("set-cookie")).toBeNull();
});

const request = (path: string, body?: unknown) =>
  new NextRequest(`http://localhost:3001${path}`, {
    method: "POST",
    headers: {
      origin: "http://localhost:3001",
      host: "localhost:3001",
      cookie: `${PLATFORM_STAFF_COOKIE}=staff-token`,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

it("keeps enrollment credentials out of the staff cookie and response body", async () => {
  vi.mocked(backendFetch).mockResolvedValueOnce(
    new Response(JSON.stringify({ data: { enrollmentRequired: true } }), {
      headers: { "set-cookie": `${PLATFORM_STAFF_COOKIE}=limited-enrollment-token; HttpOnly` },
    }),
  );
  const res = await handlePlatformLoginRequest(
    request("/api/platform/auth/login", { email: "staff@example.test", password: "test" }),
  );
  expect(res).toBeInstanceOf(NextResponse);
  if (!(res instanceof NextResponse)) throw new Error("Expected a Next.js cookie response");
  expect(await res.json()).toEqual({ enrollmentRequired: true });
  expect(res.cookies.get(PLATFORM_ENROLLMENT_COOKIE)?.value).toBe("limited-enrollment-token");
  expect(res.cookies.get(PLATFORM_STAFF_COOKIE)?.value).toBe("");
  expect(res.headers.get("set-cookie")).toContain("Path=/api/platform/auth/enroll");
});

it("does not claim successful revocation when the backend is unavailable", async () => {
  vi.mocked(backendFetch).mockRejectedValueOnce(new Error("offline"));
  const res = await handlePlatformLogoutRequest(request("/api/platform/auth/logout"));
  expect(res.status).toBe(503);
  expect(res.headers.get("set-cookie")).toBeNull();
});

it("clears the staff cookie after successful server-side revocation", async () => {
  vi.mocked(backendFetch).mockResolvedValueOnce(new Response("{}"));
  const res = await handlePlatformLogoutRequest(request("/api/platform/auth/logout"));
  expect(res.status).toBe(200);
  if (!(res instanceof NextResponse)) throw new Error("Expected a Next.js cookie response");
  expect(res.cookies.get(PLATFORM_STAFF_COOKIE)?.value).toBe("");
});

it("blocks cross-origin login without forwarding credentials", async () => {
  const res = await handlePlatformLoginRequest(
    new NextRequest("http://localhost:3001/api/platform/auth/login", {
      method: "POST",
      headers: { origin: "https://untrusted.example", host: "localhost:3001" },
      body: "{}",
    }),
  );
  expect(res.status).toBe(403);
  expect(backendFetch).not.toHaveBeenCalled();
});
