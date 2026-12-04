import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { PLATFORM_ENROLLMENT_COOKIE } from "@/lib/auth/constants";
import { backendFetch } from "@/lib/server/backend";
import { assertSameOrigin, forwardedHeaders } from "@/lib/server/request";
import { errorResponse } from "@/lib/server/response";

/**
 * Handles post.
 * @param req - Input parameter.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ step: string }> }) {
  const blocked = assertSameOrigin(req);
  if (blocked) return blocked;
  const { step } = await params;
  if (step !== "setup" && step !== "enable")
    return errorResponse(404, "NOT_FOUND", "Unknown enrollment operation");
  const token = req.cookies.get(PLATFORM_ENROLLMENT_COOKIE)?.value;
  if (!token) return errorResponse(401, "UNAUTHORIZED", "Sign in again to start enrollment");
  let body: { code: string } | undefined;
  if (step === "enable") {
    const input = z
      .object({ code: z.string().regex(/^\d{6}$/) })
      .strict()
      .safeParse(await req.json().catch(() => null));
    if (!input.success)
      return errorResponse(400, "VALIDATION_ERROR", "Enter a six-digit authenticator code");
    body = input.data;
  }
  try {
    const upstream = await backendFetch(`/platform/auth/2fa/${step}`, {
      method: "POST",
      token,
      json: body,
      headers: forwardedHeaders(req),
    });
    const payload: unknown = await upstream.json();
    const res = NextResponse.json(payload, {
      status: upstream.status,
      headers: { "Cache-Control": "no-store" },
    });
    if ((upstream.ok && step === "enable") || upstream.status === 401)
      res.cookies.set(PLATFORM_ENROLLMENT_COOKIE, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/api/platform/auth/enroll",
        maxAge: 0,
      });
    return res;
  } catch {
    return errorResponse(503, "UPSTREAM_UNAVAILABLE", "Enrollment temporarily unavailable");
  }
}
