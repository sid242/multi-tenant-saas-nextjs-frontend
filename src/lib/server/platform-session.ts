import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { PLATFORM_ROUTES } from "@/config/routes";
import { ApiError } from "@/lib/api/errors";
import { PLATFORM_STAFF_COOKIE } from "@/lib/auth/constants";
import { backendFetch } from "@/lib/server/backend";

export const getPlatformStaff = cache(async () => {
  const cookieStore = await cookies();
  const token = cookieStore.get(PLATFORM_STAFF_COOKIE)?.value;
  if (!token) return null;
  let res: Response;
  try {
    res = await backendFetch("/platform/auth/me", { token });
  } catch {
    throw new ApiError(503, "UPSTREAM_UNAVAILABLE", "Platform session service unavailable");
  }
  if (res.status === 401) return null;
  if (!res.ok) {
    const retryAfter = Number(res.headers.get("retry-after"));
    throw new ApiError(
      res.status,
      res.status === 429 ? "RATE_LIMITED" : "UPSTREAM_UNAVAILABLE",
      "Platform session could not be verified. Please retry.",
      undefined,
      res.headers.get("x-request-id") ?? undefined,
      Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
    );
  }
  const body = (await res.json().catch(() => null)) as { data?: { staff?: unknown } } | null;
  return body?.data?.staff ?? body?.data ?? body;
});

/** Express middleware requiring platform staff. */
export async function requirePlatformStaff() {
  const staff = await getPlatformStaff();
  if (!staff) {
    redirect(PLATFORM_ROUTES.LOGIN);
  }
  return staff;
}
