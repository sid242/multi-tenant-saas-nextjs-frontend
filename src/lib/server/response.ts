import { NextResponse } from "next/server";

/**
 * Handles error response.
 * @param status - Input parameter.
 * @param code - Input parameter.
 * @param message - Input parameter.
 * @param headers - Input parameter.
 */
export function errorResponse(
  status: number,
  code: string,
  message: string,
  headers?: Record<string, string>,
) {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers: { "Cache-Control": "no-store", ...headers } },
  );
}

/**
 * Redirect with a RELATIVE Location header. NextResponse.redirect needs an absolute URL, which behind
 * a load balancer can end up as the container's internal host (e.g. 0.0.0.0:3000).
 */
export function redirectTo(location: string) {
  return new NextResponse(null, {
    status: 307,
    headers: { Location: location, "Cache-Control": "no-store" },
  });
}
