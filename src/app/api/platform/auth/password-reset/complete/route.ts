import { NextResponse, type NextRequest } from "next/server";

import { completeStaffPasswordResetSchema } from "@/config/platform-auth";
import { backendFetch } from "@/lib/server/backend";
import { assertSameOrigin, forwardedHeaders } from "@/lib/server/request";
import { errorResponse } from "@/lib/server/response";

/**
 * Handles post.
 * @param req - Input parameter.
 */
export async function POST(req: NextRequest) {
  const blocked = assertSameOrigin(req);
  if (blocked) return blocked;
  const input = completeStaffPasswordResetSchema.safeParse(await req.json().catch(() => null));
  if (!input.success)
    return errorResponse(
      400,
      "VALIDATION_ERROR",
      "A valid reset token and strong password are required",
    );
  try {
    const upstream = await backendFetch("/platform/auth/password-reset/complete", {
      method: "POST",
      json: input.data,
      headers: forwardedHeaders(req),
    });
    const payload: unknown = await upstream.json();
    return NextResponse.json(payload, {
      status: upstream.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return errorResponse(503, "UPSTREAM_UNAVAILABLE", "Service temporarily unavailable");
  }
}
