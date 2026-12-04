import { NextResponse, type NextRequest } from "next/server";

import { REFRESH_GUARD_COOKIE, SUPPORT_SESSION_COOKIE } from "@/lib/auth/constants";
import { applyAuthCookies, clearAuthCookies, setRefreshGuard } from "@/lib/auth/cookies";
import { safeNextPath, tenantSlugFromPath } from "@/lib/auth/paths";
import { refreshTokens } from "@/lib/server/refresh";
import { assertSameOrigin } from "@/lib/server/request";
import { errorResponse, redirectTo } from "@/lib/server/response";

export const dynamic = "force-dynamic";

/**
 * GET  (browser navigation): used by server components when the access token is missing/expired.
 *      Refreshes, then bounces back to `next`. Falls back to /login when the session is over.
 * POST (fetch from the API client): refreshes and answers 204 / 401.
 */
export async function GET(req: NextRequest) {
  if (req.cookies.get(SUPPORT_SESSION_COOKIE)?.value)
    return errorResponse(401, "SUPPORT_SESSION_EXPIRED", "Support session expired");
  const next = safeNextPath(req.nextUrl.searchParams.get("next"));
  const slug = tenantSlugFromPath(next);
  const loginPath = slug ? `/w/${slug}/login` : "/login";
  const loginUrl = `${loginPath}?next=${encodeURIComponent(next)}`;

  // Loop guard: if we refreshed seconds ago and still landed here, the backend rejected the new token.
  if (req.cookies.get(REFRESH_GUARD_COOKIE)) return clearAuthCookies(redirectTo(loginUrl));

  const result = await refreshTokens(req);
  if (result.ok) return setRefreshGuard(applyAuthCookies(redirectTo(next), result.tokens));
  if (result.reason === "invalid") return clearAuthCookies(redirectTo(loginUrl));
  return errorResponse(
    503,
    "UPSTREAM_UNAVAILABLE",
    "The service is temporarily unavailable. Please try again shortly.",
  );
}

/**
 * Handles post.
 * @param req - Input parameter.
 */
export async function POST(req: NextRequest) {
  const blocked = assertSameOrigin(req);
  if (blocked) return blocked;
  if (req.cookies.get(SUPPORT_SESSION_COOKIE)?.value)
    return errorResponse(401, "SUPPORT_SESSION_EXPIRED", "Support session expired");

  const result = await refreshTokens(req);
  if (result.ok) return applyAuthCookies(new NextResponse(null, { status: 204 }), result.tokens);
  if (result.reason === "invalid")
    return clearAuthCookies(errorResponse(401, "UNAUTHORIZED", "Session expired"));
  return errorResponse(503, "UPSTREAM_UNAVAILABLE", "Service temporarily unavailable");
}
