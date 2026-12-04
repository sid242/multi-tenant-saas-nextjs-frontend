import { NextResponse, type NextRequest } from "next/server";

import { backendFetch } from "@/lib/server/backend";
import { forwardedHeaders } from "@/lib/server/request";
import { errorResponse } from "@/lib/server/response";

export const dynamic = "force-dynamic";

/**
 * Retrieves the target value.
 * @param req - Input parameter.
 */
export async function GET(req: NextRequest) {
  const search = req.nextUrl.search || "";
  try {
    const upstream = await backendFetch(`/auth/sso/initiate${search}`, {
      method: "GET",
      headers: forwardedHeaders(req),
    });
    const data: unknown = await upstream.json().catch(() => null);
    return NextResponse.json(data ?? {}, {
      status: upstream.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return errorResponse(503, "UPSTREAM_UNAVAILABLE", "Service temporarily unavailable");
  }
}
