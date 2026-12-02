import "server-only";

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import {
  ACCESS_COOKIE,
  IMPERSONATOR_BACKUP_COOKIE,
  PLATFORM_STAFF_COOKIE,
  REFRESH_COOKIE,
  REFRESH_COOKIE_PATH,
} from "@/lib/auth/constants";
import { backendFetch } from "@/lib/server/backend";
import { assertSameOrigin, forwardedHeaders } from "@/lib/server/request";
import { errorResponse } from "@/lib/server/response";

const impersonationInputSchema = z
  .object({
    targetUserId: z.string().uuid(),
    reason: z.string().trim().min(5).max(500),
    durationMinutes: z.number().int().min(5).max(120).default(30),
  })
  .strict();

/** Global identity substitution is retired in favor of approved workspace support. */
export async function handleImpersonateRequest(req: NextRequest): Promise<Response> {
  const blocked = assertSameOrigin(req);
  if (blocked) return blocked;
  if (!req.cookies.get(ACCESS_COOKIE)?.value && !req.cookies.get(PLATFORM_STAFF_COOKIE)?.value)
    return errorResponse(401, "UNAUTHORIZED", "Not signed in");
  const input = impersonationInputSchema.safeParse(await req.json().catch(() => null));
  if (!input.success)
    return errorResponse(
      400,
      "INVALID_IMPERSONATION",
      "Provide a valid target, reason and duration",
    );
  return errorResponse(
    403,
    "APPROVAL_REQUIRED",
    "Use workspace-scoped support with verified approval",
  );
}

/** Drain legacy sessions without restoring a parked administrator credential. */
export async function handleStopImpersonateRequest(req: NextRequest): Promise<Response> {
  const blocked = assertSameOrigin(req);
  if (blocked) return blocked;
  if (!req.cookies.has(IMPERSONATOR_BACKUP_COOKIE))
    return errorResponse(400, "NOT_IMPERSONATING", "No active impersonation session");
  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  if (token) {
    try {
      const upstream = await backendFetch("/auth/stop-impersonate", {
        method: "POST",
        token,
        headers: forwardedHeaders(req),
      });
      // A rejected credential is already unusable. An outage requires a retry.
      if (!upstream.ok && upstream.status !== 401)
        return errorResponse(503, "REVOCATION_FAILED", "Could not end the session. Try again.");
    } catch {
      return errorResponse(503, "REVOCATION_FAILED", "Could not end the session. Try again.");
    }
  }
  const secure = process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false";
  const res = NextResponse.json(
    { ok: true, reauthenticationRequired: true },
    { headers: { "Cache-Control": "no-store" } },
  );
  for (const cookie of [ACCESS_COOKIE, PLATFORM_STAFF_COOKIE, IMPERSONATOR_BACKUP_COOKIE])
    res.cookies.set(cookie, "", { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: REFRESH_COOKIE_PATH,
    maxAge: 0,
  });
  return res;
}
