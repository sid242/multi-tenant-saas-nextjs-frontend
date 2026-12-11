import { NextResponse, type NextRequest } from "next/server";

import { backendFetch } from "@/lib/server/backend";
import { errorResponse } from "@/lib/server/response";

const MAX_ASSET_BYTES = 5 * 1024 * 1024;
const SAFE_AVATAR_KEY_RE = /^avatars\/[a-zA-Z0-9._/-]+$/;
const SAFE_BRANDING_KEY_RE = /^tenants\/[a-zA-Z0-9-]+\/branding\/[a-zA-Z0-9._-]+$/;

const ALLOWED_ASSET_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "image/x-icon",
  "image/vnd.microsoft.icon",
]);

function isSafeAssetKey(key: string): boolean {
  if (!key || key.includes("..") || key.includes("\\") || key.startsWith("/")) return false;
  return SAFE_AVATAR_KEY_RE.test(key) || SAFE_BRANDING_KEY_RE.test(key);
}

async function readBoundedBytes(
  body: ReadableStream<Uint8Array>,
  maxBytes: number,
): Promise<Uint8Array | null> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    await reader.cancel().catch(() => {});
    return null;
  }

  if (total === 0) return null;
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get("key")?.trim() ?? "";
  if (!isSafeAssetKey(key)) {
    return errorResponse(404, "NOT_FOUND", "Asset not found");
  }

  try {
    const response = await backendFetch(`/public/assets?key=${encodeURIComponent(key)}`, {
      redirect: "manual",
    });
    const location = response.headers.get("location");
    if (response.status !== 302 || !location) {
      await response.body?.cancel();
      return errorResponse(
        response.status === 404 ? 404 : 503,
        "ASSET_UNAVAILABLE",
        "Asset unavailable",
      );
    }

    let targetUrl: URL;
    try {
      targetUrl = new URL(location);
    } catch {
      return errorResponse(502, "ASSET_UNAVAILABLE", "Asset unavailable");
    }
    if (!["http:", "https:"].includes(targetUrl.protocol)) {
      return errorResponse(502, "ASSET_UNAVAILABLE", "Asset unavailable");
    }

    const asset = await fetch(targetUrl.toString(), {
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    const type = asset.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
    const rawLength = asset.headers.get("content-length");
    const declaredLength = rawLength !== null ? Number(rawLength) : null;

    if (
      !asset.ok ||
      !asset.body ||
      !type ||
      !ALLOWED_ASSET_TYPES.has(type) ||
      (declaredLength !== null &&
        (!Number.isFinite(declaredLength) ||
          declaredLength <= 0 ||
          declaredLength > MAX_ASSET_BYTES))
    ) {
      await asset.body?.cancel();
      return errorResponse(502, "ASSET_UNAVAILABLE", "Asset unavailable");
    }

    const bytes = await readBoundedBytes(asset.body, MAX_ASSET_BYTES);
    if (!bytes) {
      return errorResponse(502, "ASSET_UNAVAILABLE", "Asset unavailable");
    }

    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "Content-Type": type,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
        "X-Content-Type-Options": "nosniff",
        ...(type === "image/svg+xml"
          ? { "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" }
          : {}),
      },
    });
  } catch {
    return errorResponse(503, "ASSET_UNAVAILABLE", "Asset unavailable");
  }
}
