import { isIP } from "node:net";

import { errorResponse } from "./response";

/**
 * CSRF defence for cookie-authenticated requests (on top of SameSite=Lax):
 * the browser's Origin (or Sec-Fetch-Site) must match our own host.
 */
export function assertSameOrigin(req: Request): Response | null {
  const origin = req.headers.get("origin");
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host"))
    ?.split(",")[0]
    ?.trim();

  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) return null;

      // In development, also accept localhost, loopback, or origins listed in ALLOWED_DEV_ORIGINS
      if (process.env.NODE_ENV !== "production") {
        const originHostname = new URL(origin).hostname.toLowerCase();
        const allowed = (process.env.ALLOWED_DEV_ORIGINS ?? "")
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        if (
          allowed.includes(originHostname) ||
          originHostname === "localhost" ||
          originHostname === "127.0.0.1" ||
          /^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(originHostname)
        ) {
          return null;
        }
      }
    } catch {
      /* fall through */
    }
    return errorResponse(403, "FORBIDDEN_ORIGIN", "Cross-origin request blocked");
  }
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return errorResponse(403, "FORBIDDEN_ORIGIN", "Cross-origin request blocked");
  }
  return null;
}

/**
 * Select from the right of an edge-appended chain, never its caller-controlled prefix.
 * Zero disables IP forwarding for deployments without a configured trusted ingress.
 */
export function forwardedClientIp(req: Request): string | undefined {
  const hops = Number(process.env.CLIENT_IP_TRUSTED_HOPS ?? 0);
  if (!Number.isInteger(hops) || hops < 1 || hops > 16) return undefined;
  const chain = req.headers.get("x-forwarded-for")?.split(",");
  const address = chain?.[chain.length - hops]?.trim();
  return address && isIP(address) ? address : undefined;
}

/** Backend identity headers are generated here; browser-supplied x-client-ip is ignored. */
export function forwardedHeaders(req: Request): Record<string, string | undefined> {
  const requestId = req.headers.get("x-request-id");
  const supportHeader = req.headers.get("x-support-session-id");
  const cookieHeader = req.headers.get("cookie") ?? "";
  const cookieMatch = cookieHeader.match(/(?:^|;\s*)support_session_id=([^;]+)/);
  const supportSession = supportHeader ?? cookieMatch?.[1] ?? undefined;

  const localeCookieMatch = cookieHeader.match(/(?:^|;\s*)app_locale=([^;]+)/);
  const localeFromCookie = localeCookieMatch?.[1] ?? undefined;
  const locale = req.headers.get("x-locale") ?? localeFromCookie;
  const acceptLanguage = req.headers.get("accept-language") ?? undefined;

  const host = (
    req.headers.get("x-client-host") ??
    req.headers.get("x-forwarded-host") ??
    req.headers.get("host")
  )
    ?.split(",")[0]
    ?.trim();

  return {
    "x-request-id":
      requestId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId)
        ? requestId
        : crypto.randomUUID(),
    "x-client-ip": forwardedClientIp(req),
    "x-forwarded-host": host,
    "x-client-host": host,
    "user-agent": req.headers.get("user-agent") ?? undefined,
    "x-support-session-id": supportSession,
    "x-locale": locale,
    "accept-language": acceptLanguage,
  };
}
