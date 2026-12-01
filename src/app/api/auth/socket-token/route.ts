import { type NextRequest } from "next/server";

import { ACCESS_COOKIE, SUPPORT_SESSION_COOKIE } from "@/lib/auth/constants";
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
  const support = Boolean(req.cookies.get(SUPPORT_SESSION_COOKIE)?.value);
  const supportExpired = () =>
    errorResponse(401, "SUPPORT_SESSION_EXPIRED", "Support session expired");
  if (!current && support) return supportExpired();
  if (!current) return errorResponse(401, "UNAUTHORIZED", "Session expired");
  // The browser shares refreshSession() with normal API calls before retrying this request.
  const response = await requestSocketTicket(req, current, "tenant");
  return support && response.status === 401 ? supportExpired() : response;
}
