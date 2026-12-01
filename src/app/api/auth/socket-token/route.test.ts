import { NextRequest, NextResponse } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";

import { ACCESS_COOKIE, SUPPORT_SESSION_COOKIE } from "@/lib/auth/constants";
import { refreshTokens } from "@/lib/server/refresh";
import { requestSocketTicket } from "@/lib/server/socket-ticket";

import { GET } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/refresh", () => ({ refreshTokens: vi.fn() }));
vi.mock("@/lib/server/socket-ticket", () => ({ requestSocketTicket: vi.fn() }));
vi.mock("@/lib/server/request", () => ({ assertSameOrigin: () => null }));
beforeEach(() => vi.clearAllMocks());

it("returns 401 without refreshing or clearing cookies when access is missing", async () => {
  const response = await GET(new NextRequest("http://localhost/api/auth/socket-token"));
  expect(response.status).toBe(401);
  expect(response.headers.has("set-cookie")).toBe(false);
  expect(refreshTokens).not.toHaveBeenCalled();
  expect(requestSocketTicket).not.toHaveBeenCalled();
});

it.each([true, false])(
  "marks rejected support tickets without changing cookies (access=%s)",
  async (hasAccess) => {
    vi.mocked(requestSocketTicket).mockResolvedValue(
      NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Expired" } }, { status: 401 }),
    );
    const cookies = [
      `${SUPPORT_SESSION_COOKIE}=support-session`,
      ...(hasAccess ? [`${ACCESS_COOKIE}=support-token`] : []),
    ];
    const response = await GET(
      new NextRequest("http://localhost/api/auth/socket-token", {
        headers: { cookie: cookies.join("; ") },
      }),
    );
    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("SUPPORT_SESSION_EXPIRED");
    expect(response.headers.has("set-cookie")).toBe(false);
  },
);

it("leaves refresh coordination to the browser when ticket issuance rejects access", async () => {
  vi.mocked(requestSocketTicket).mockResolvedValue(
    NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Session expired" } },
      { status: 401 },
    ),
  );
  const response = await GET(
    new NextRequest("http://localhost/api/auth/socket-token", {
      headers: { cookie: `${ACCESS_COOKIE}=expired-access` },
    }),
  );
  expect(response.status).toBe(401);
  expect(response.headers.has("set-cookie")).toBe(false);
  expect(refreshTokens).not.toHaveBeenCalled();
});
