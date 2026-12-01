import { type NextRequest } from "next/server";

import { ACCESS_COOKIE } from "@/lib/auth/constants";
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
  if (!current) return errorResponse(401, "UNAUTHORIZED", "Session expired");
  // The browser shares refreshSession() with normal API calls before retrying this request.
  return requestSocketTicket(req, current, "tenant");
}
