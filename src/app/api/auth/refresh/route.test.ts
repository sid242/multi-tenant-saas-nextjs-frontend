import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";

import { REFRESH_COOKIE, SUPPORT_SESSION_COOKIE } from "@/lib/auth/constants";
import { refreshTokens } from "@/lib/server/refresh";

import { GET, POST } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/refresh", () => ({ refreshTokens: vi.fn() }));

it.each([GET, POST])("does not refresh or clear cookies during support access", async (handler) => {
  const response = await handler(
    new NextRequest("http://localhost/api/auth/refresh", {
      headers: { cookie: `${SUPPORT_SESSION_COOKIE}=support; ${REFRESH_COOKIE}=customer` },
    }),
  );
  expect(response.status).toBe(401);
  expect(response.headers.has("set-cookie")).toBe(false);
  expect(refreshTokens).not.toHaveBeenCalled();
});
