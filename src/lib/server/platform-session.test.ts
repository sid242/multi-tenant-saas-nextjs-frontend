import { beforeEach, expect, it, vi } from "vitest";

import { PLATFORM_STAFF_COOKIE } from "@/lib/auth/constants";

import { backendFetch } from "./backend";
import { getPlatformStaff } from "./platform-session";

const { cookieGet } = vi.hoisted(() => ({ cookieGet: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: cookieGet }) }));
vi.mock("./backend", () => ({ backendFetch: vi.fn() }));
beforeEach(() => {
  vi.resetAllMocks();
  cookieGet.mockReturnValue({ value: "staff-token" });
});

it("does not call upstream without a staff cookie", async () => {
  cookieGet.mockReturnValue(undefined);
  expect(await getPlatformStaff()).toBeNull();
  expect(cookieGet).toHaveBeenCalledWith(PLATFORM_STAFF_COOKIE);
  expect(backendFetch).not.toHaveBeenCalled();
});

it("treats a confirmed 401 as an expired or revoked session", async () => {
  vi.mocked(backendFetch).mockResolvedValueOnce(new Response(null, { status: 401 }));
  expect(await getPlatformStaff()).toBeNull();
});

it.each([429, 503])("keeps upstream %i distinct from an absent session", async (status) => {
  vi.mocked(backendFetch).mockResolvedValueOnce(
    new Response(null, {
      status,
      headers: { "retry-after": "19", "x-request-id": "request-123" },
    }),
  );
  await expect(getPlatformStaff()).rejects.toMatchObject({
    status,
    retryAfter: 19,
    requestId: "request-123",
  });
});

it("maps network failures to availability errors", async () => {
  vi.mocked(backendFetch).mockRejectedValueOnce(new Error("offline"));
  await expect(getPlatformStaff()).rejects.toMatchObject({
    status: 503,
    code: "UPSTREAM_UNAVAILABLE",
  });
});
