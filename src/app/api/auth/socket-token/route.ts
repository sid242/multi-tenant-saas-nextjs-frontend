import { type NextRequest } from "next/server";

import { ACCESS_COOKIE } from "@/lib/auth/constants";
import { applyAuthCookies, clearAuthCookies } from "@/lib/auth/cookies";
import { refreshTokens } from "@/lib/server/refresh";
import { assertSameOrigin } from "@/lib/server/request";
import { errorResponse } from "@/lib/server/response";
import { requestSocketTicket } from "@/lib/server/socket-ticket";

export const dynamic = "force-dynamic";

/**
 * Page JavaScript receives only a single-use, 60-second socket ticket.
 * The underlying API credential stays in httpOnly cookies and server-side storage.
 */
export async function GET(req: NextRequest) {
  const blocked = assertSameOrigin(req);
  if (blocked) return blocked;

  const current = req.cookies.get(ACCESS_COOKIE)?.value;
  if (current) {
    const response = await requestSocketTicket(req, current, "tenant");
    if (response.status !== 401) return response;
  }

  const result = await refreshTokens(req);
  if (result.ok) {
    return applyAuthCookies(
      await requestSocketTicket(req, result.tokens.accessToken, "tenant"),
      result.tokens,
    );
  }
  if (result.reason === "invalid")
    return clearAuthCookies(errorResponse(401, "UNAUTHORIZED", "Session expired"));
  return errorResponse(503, "UPSTREAM_UNAVAILABLE", "Service temporarily unavailable");
}
