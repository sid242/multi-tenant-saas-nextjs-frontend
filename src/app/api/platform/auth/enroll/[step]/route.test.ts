import { NextRequest, NextResponse } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";

import { PLATFORM_ENROLLMENT_COOKIE, PLATFORM_STAFF_COOKIE } from "@/lib/auth/constants";
import { backendFetch } from "@/lib/server/backend";

import { POST } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/backend", () => ({ backendFetch: vi.fn() }));
beforeEach(() => vi.resetAllMocks());

const request = (cookie: string, body = "{}") =>
  new NextRequest("http://localhost:3001/api/platform/auth/enroll/enable", {
    method: "POST",
    headers: { host: "localhost:3001", origin: "http://localhost:3001", cookie },
    body,
  });

it("requires a restricted enrollment cookie rather than a normal staff cookie", async () => {
  const res = await POST(request(`${PLATFORM_STAFF_COOKIE}=staff-token`), {
    params: Promise.resolve({ step: "setup" }),
  });
  expect(res.status).toBe(401);
  expect(backendFetch).not.toHaveBeenCalled();
});

it("does not allow arbitrary enrollment upstream paths", async () => {
  const res = await POST(request(`${PLATFORM_ENROLLMENT_COOKIE}=limited-token`), {
    params: Promise.resolve({ step: "../staff" }),
  });
  expect(res.status).toBe(404);
  expect(backendFetch).not.toHaveBeenCalled();
});

it("validates the authenticator code and removes the enrollment cookie after success", async () => {
  vi.mocked(backendFetch).mockResolvedValueOnce(
    new Response(JSON.stringify({ data: { recoveryCodes: ["ABCDEF1234"] } })),
  );
  const res = await POST(
    request(`${PLATFORM_ENROLLMENT_COOKIE}=limited-token`, JSON.stringify({ code: "123456" })),
    { params: Promise.resolve({ step: "enable" }) },
  );
  expect(res.status).toBe(200);
  if (!(res instanceof NextResponse)) throw new Error("Expected a Next.js cookie response");
  expect(backendFetch).toHaveBeenCalledWith(
    "/platform/auth/2fa/enable",
    expect.objectContaining({ token: "limited-token", json: { code: "123456" } }),
  );
  expect(res.cookies.get(PLATFORM_ENROLLMENT_COOKIE)?.value).toBe("");
});
