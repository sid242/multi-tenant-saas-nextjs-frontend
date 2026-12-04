import type { NextResponse } from "next/server";

import {
  ACCESS_COOKIE,
  PLATFORM_STAFF_COOKIE,
  REFRESH_COOKIE,
  REFRESH_COOKIE_PATH,
  REFRESH_GUARD_COOKIE,
} from "./constants";
import { decodeJwt } from "./jwt";

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

const now = () => Math.floor(Date.now() / 1000);

function baseOptions() {
  if (process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE === "false") {
    throw new Error("COOKIE_SECURE=false is forbidden in production.");
  }
  const secure = process.env.NODE_ENV === "production";
  return { httpOnly: true, secure, sameSite: "lax" as const };
}

/**
 * Tokens live in httpOnly cookies: page JavaScript (and therefore XSS) can never read them.
 * The access cookie expires slightly BEFORE the JWT so the next request notices and refreshes in time.
 */
export function applyAuthCookies<T extends NextResponse>(res: T, tokens: Tokens): T {
  const accessExp = decodeJwt(tokens.accessToken)?.exp;
  const refreshExp = decodeJwt(tokens.refreshToken)?.exp;

  res.cookies.set(ACCESS_COOKIE, tokens.accessToken, {
    ...baseOptions(),
    path: "/",
    maxAge: accessExp ? Math.max(accessExp - now() - 10, 1) : 600,
  });
  res.cookies.set(REFRESH_COOKIE, tokens.refreshToken, {
    ...baseOptions(),
    path: REFRESH_COOKIE_PATH,
    maxAge: refreshExp ? Math.max(refreshExp - now(), 1) : 60 * 60 * 24 * 7,
  });
  return res;
}

/**
 * Clears auth cookies.
 * @param res - Input parameter.
 */
export function clearAuthCookies<T extends NextResponse>(res: T): T {
  res.cookies.set(ACCESS_COOKIE, "", { ...baseOptions(), path: "/", maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, "", { ...baseOptions(), path: REFRESH_COOKIE_PATH, maxAge: 0 });
  res.cookies.set(REFRESH_GUARD_COOKIE, "", {
    ...baseOptions(),
    path: REFRESH_COOKIE_PATH,
    maxAge: 0,
  });
  return res;
}

/** Marks "we just refreshed" for a few seconds (see refresh route). */
export function setRefreshGuard<T extends NextResponse>(res: T): T {
  res.cookies.set(REFRESH_GUARD_COOKIE, "1", {
    ...baseOptions(),
    path: REFRESH_COOKIE_PATH,
    maxAge: 10,
  });
  return res;
}

/**
 * Applies platform staff cookie.
 * @param res - Input parameter.
 * @param token - Input parameter.
 */
export function applyPlatformStaffCookie<T extends NextResponse>(res: T, token: string): T {
  const exp = decodeJwt(token)?.exp;
  res.cookies.set(PLATFORM_STAFF_COOKIE, token, {
    ...baseOptions(),
    path: "/",
    maxAge: exp ? Math.max(exp - now() - 10, 1) : 8 * 60 * 60,
  });
  return res;
}

/**
 * Clears platform staff cookie.
 * @param res - Input parameter.
 */
export function clearPlatformStaffCookie<T extends NextResponse>(res: T): T {
  res.cookies.set(PLATFORM_STAFF_COOKIE, "", {
    ...baseOptions(),
    path: "/",
    maxAge: 0,
  });
  return res;
}
