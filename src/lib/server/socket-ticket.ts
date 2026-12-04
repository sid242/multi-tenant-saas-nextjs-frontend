import "server-only";

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { backendFetch } from "./backend";
import { forwardedHeaders } from "./request";
import { errorResponse } from "./response";
import { resolveClientSocketUrl } from "./socket-url";
import { tenantIdentifierFromRequest } from "./tenant-context";

const ticketResponseSchema = z.object({ data: z.object({ token: z.string().min(1) }) });

/**
 * Requests socket ticket.
 * @param req - Input parameter.
 * @param credential - Input parameter.
 * @param scope - Input parameter.
 */
export async function requestSocketTicket(
  req: NextRequest,
  credential: string,
  scope: "tenant" | "platform",
) {
  try {
    const workspaceSlug = scope === "tenant" ? await tenantIdentifierFromRequest(req) : undefined;
    const upstream = await backendFetch(
      scope === "platform" ? "/platform/auth/socket-ticket" : "/auth/socket-ticket",
      {
        method: "POST",
        token: credential,
        headers: forwardedHeaders(req),
        json: { scope, ...(workspaceSlug ? { workspaceSlug } : {}) },
      },
    );
    if (upstream.status === 401 || upstream.status === 403)
      return errorResponse(401, "UNAUTHORIZED", "Session expired");
    if (upstream.status === 429) {
      const retryAfter = upstream.headers.get("Retry-After");
      return errorResponse(
        429,
        "RATE_LIMITED",
        "Too many realtime requests. Please try again later.",
        retryAfter ? { "Retry-After": retryAfter } : undefined,
      );
    }
    if (!upstream.ok)
      return errorResponse(503, "UPSTREAM_UNAVAILABLE", "Realtime service temporarily unavailable");
    const result = ticketResponseSchema.safeParse(await upstream.json());
    if (!result.success)
      return errorResponse(503, "UPSTREAM_UNAVAILABLE", "Realtime service temporarily unavailable");
    return NextResponse.json(
      { token: result.data.data.token, url: resolveClientSocketUrl(req) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return errorResponse(503, "UPSTREAM_UNAVAILABLE", "Realtime service temporarily unavailable");
  }
}
