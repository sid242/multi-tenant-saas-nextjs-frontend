import type { NextRequest } from "next/server";

import { ACCESS_COOKIE, PLATFORM_STAFF_COOKIE } from "@/lib/auth/constants";
import { backendFetch } from "@/lib/server/backend";
import { handleImpersonateRequest, handleStopImpersonateRequest } from "@/lib/server/impersonation";
import {
  handlePlatform2FaVerifyRequest,
  handlePlatformLoginRequest,
  handlePlatformLogoutRequest,
} from "@/lib/server/platform-auth";
import { assertSameOrigin, forwardedHeaders } from "@/lib/server/request";
import { errorResponse } from "@/lib/server/response";
import { tenantIdentifierFromRequest } from "@/lib/server/tenant-context";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };

const PASSTHROUGH_HEADERS = [
  "content-type",
  "retry-after",
  "x-request-id",
  "x-accel-buffering",
  "ratelimit",
  "ratelimit-policy",
];
const MAX_BODY_BYTES = 1_000_000; // matches the backend's 1mb JSON limit; uploads go straight to S3
// Browser-facing resources only. Auth delegates are handled before this allowlist.
const RESOURCE_PREFIXES = new Set([
  "users",
  "files",
  "tasks",
  "tenants",
  "groups",
  "org",
  "rbac",
  "policies",
  "leads",
  "notifications",
  "search",
  "platform",
  "email-templates",
  "billing",
  "plans",
  "developers",
  "feature-flags",
  "announcements",
  "chat",
  "consent",
  "feedback",
  "geo",
  "addresses",
  "public",
  "meta",
  "whatsapp",
  "tenant",
]);

/**
 * Same-origin gateway from the browser to the backend API. It turns the httpOnly access cookie into a
 * Bearer token, forwards the client IP, routes authentication actions to dedicated BFF session handlers,
 * and isolates platform staff credentials from customer tenant credentials.
 */
async function handler(req: NextRequest, { params }: Ctx) {
  const { path } = (await params) ?? {};
  // Validate decoded catch-all segments before URL normalization or credential selection.
  if (
    !path?.length ||
    path.some(
      (segment) =>
        !segment ||
        segment === "." ||
        segment === ".." ||
        /[/\\%\u0000-\u001f\u007f]/.test(segment),
    )
  ) {
    return errorResponse(404, "NOT_FOUND", "Not found");
  }
  const upstreamPath = `/${path?.map?.(encodeURIComponent)?.join("/") ?? ""}`;
  if (new URL(upstreamPath, "http://bff.invalid").pathname !== upstreamPath) {
    return errorResponse(404, "NOT_FOUND", "Not found");
  }

  // Impersonation handlers
  if (upstreamPath === "/auth/impersonate") {
    return handleImpersonateRequest(req);
  }
  if (upstreamPath === "/auth/stop-impersonate") {
    return handleStopImpersonateRequest(req);
  }

  // Tenant customer auth must use dedicated /api/auth routes
  if (upstreamPath === "/auth" || upstreamPath.startsWith("/auth/")) {
    return errorResponse(404, "NOT_FOUND", "Not found");
  }

  // Dedicated Platform auth route delegates (Finding 1)
  if (upstreamPath === "/platform/auth/login") {
    return handlePlatformLoginRequest(req);
  }
  if (upstreamPath === "/platform/auth/2fa/verify") {
    return handlePlatform2FaVerifyRequest(req);
  }
  if (upstreamPath === "/platform/auth/logout") {
    return handlePlatformLogoutRequest(req);
  }

  const isCapabilitiesRead =
    upstreamPath === "/me/capabilities" && ["GET", "HEAD"].includes(req.method);
  if (!isCapabilitiesRead && (!path?.[0] || !RESOURCE_PREFIXES.has(path[0]))) {
    return errorResponse(404, "NOT_FOUND", "Not found");
  }

  if (req?.method !== "GET" && req?.method !== "HEAD") {
    const blocked = assertSameOrigin(req);
    if (blocked) return blocked;
  }

  // Finding 2 Fix: Route-aware credential selection.
  // /platform/* and /plans/platform routes strictly require the platform staff cookie, preventing
  // a customer tenant session cookie from mistakenly masking or replacing staff credentials.
  const isPlatformRoute =
    upstreamPath === "/platform" ||
    upstreamPath.startsWith("/platform/") ||
    upstreamPath === "/plans/platform" ||
    upstreamPath.startsWith("/plans/platform/") ||
    upstreamPath === "/billing/platform" ||
    upstreamPath.startsWith("/billing/platform/") ||
    upstreamPath === "/feature-flags/platform" ||
    upstreamPath.startsWith("/feature-flags/platform/") ||
    upstreamPath === "/announcements/platform" ||
    upstreamPath.startsWith("/announcements/platform/");

  const isPublicRoute =
    upstreamPath === "/plans" ||
    upstreamPath === "/public/plans" ||
    upstreamPath === "/billing" ||
    upstreamPath === "/announcements/changelog" ||
    upstreamPath === "/tenants/check-slug" ||
    upstreamPath.startsWith("/tenants/public/");

  const token = isPlatformRoute
    ? req?.cookies?.get?.(PLATFORM_STAFF_COOKIE)?.value
    : req?.cookies?.get?.(ACCESS_COOKIE)?.value;

  if (!token && !isPublicRoute) return errorResponse(401, "UNAUTHORIZED", "Not signed in");

  // Finding 3 Fix: Bounded, byte-accurate body length validation.
  // UTF-16 string .length miscalculates multibyte characters; we check Content-Length header
  // and arrayBuffer.byteLength against the exact 1MB threshold.
  let body: string | undefined;
  if (req?.method !== "GET" && req?.method !== "HEAD") {
    const contentLengthHeader = req?.headers?.get?.("content-length");
    if (contentLengthHeader) {
      const parsedLength = parseInt(contentLengthHeader, 10);
      if (!Number.isNaN(parsedLength) && parsedLength > MAX_BODY_BYTES) {
        return errorResponse(413, "PAYLOAD_TOO_LARGE", "Payload too large");
      }
    }

    const reader = req.body?.getReader();
    if (reader) {
      const chunks: Uint8Array[] = [];
      let size = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > MAX_BODY_BYTES) {
            await reader.cancel();
            return errorResponse(413, "PAYLOAD_TOO_LARGE", "Payload too large");
          }
          chunks.push(value);
        }
        const bytes = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) {
          bytes.set(chunk, offset);
          offset += chunk.byteLength;
        }
        if (size > 0) body = new TextDecoder().decode(bytes);
      } catch {
        return errorResponse(400, "BAD_REQUEST", "Unable to read request body");
      } finally {
        reader.releaseLock();
      }
    }
  }

  let upstream: Response;
  const tenantId = isPlatformRoute ? undefined : await tenantIdentifierFromRequest(req);
  try {
    upstream = await backendFetch(upstreamPath, {
      method: req?.method,
      token,
      search: req?.nextUrl?.search ?? "",
      body: body || undefined,
      ...(upstreamPath === "/files/events/stream" ? { signal: req.signal } : {}),
      headers: {
        ...forwardedHeaders(req),
        "content-type": body ? "application/json" : undefined,
        ...(tenantId ? { "x-tenant-id": tenantId } : {}),
      },
    });
  } catch {
    return errorResponse(503, "UPSTREAM_UNAVAILABLE", "Service temporarily unavailable");
  }

  const headers = new Headers({ "Cache-Control": "no-store" });
  for (const name of PASSTHROUGH_HEADERS) {
    const value = upstream?.headers?.get?.(name);
    if (value) headers.set(name, value);
  }
  // Session cookies are managed exclusively by the dedicated authentication handlers.
  return new Response(upstream?.status === 204 ? null : upstream?.body, {
    status: upstream?.status ?? 200,
    headers,
  });
}

// Finding 4 Fix: Export HEAD alongside standard HTTP methods
export {
  handler as GET,
  handler as POST,
  handler as PUT,
  handler as PATCH,
  handler as DELETE,
  handler as HEAD,
};
