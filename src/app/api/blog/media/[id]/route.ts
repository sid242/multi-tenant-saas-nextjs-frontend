import { NextResponse, type NextRequest } from "next/server";

import { PLATFORM_STAFF_COOKIE } from "@/lib/auth/constants";
import { backendFetch } from "@/lib/server/backend";
import { errorResponse } from "@/lib/server/response";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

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

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return errorResponse(404, "NOT_FOUND", "Image not found");
  const preview = req.nextUrl.searchParams.get("preview") === "1";
  const token = preview ? req.cookies.get(PLATFORM_STAFF_COOKIE)?.value : undefined;
  if (preview && !token) return errorResponse(401, "UNAUTHORIZED", "Staff authentication required");
  try {
    const response = await backendFetch(
      preview ? `/platform/blog/media/${id}/preview` : `/public/blog/media/${id}`,
      { token, redirect: "manual" },
    );
    const location = response.headers.get("location");
    if (response.status !== 302 || !location) {
      await response.body?.cancel();
      return errorResponse(
        response.status === 404 ? 404 : 503,
        "IMAGE_UNAVAILABLE",
        "Image unavailable",
      ); // The location comes exclusively from our authenticated backend's S3 signer.
    }

    let targetUrl: URL;
    try {
      targetUrl = new URL(location);
    } catch {
      return errorResponse(502, "IMAGE_UNAVAILABLE", "Image unavailable");
    }
    if (!["http:", "https:"].includes(targetUrl.protocol)) {
      return errorResponse(502, "IMAGE_UNAVAILABLE", "Image unavailable");
    }

    const image = await fetch(targetUrl.toString(), {
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    const type = image.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
    const rawLength = image.headers.get("content-length");
    const declaredLength = rawLength !== null ? Number(rawLength) : null;

    if (
      !image.ok ||
      !image.body ||
      !type ||
      !ALLOWED_IMAGE_TYPES.has(type) ||
      (declaredLength !== null &&
        (!Number.isFinite(declaredLength) ||
          declaredLength <= 0 ||
          declaredLength > MAX_IMAGE_BYTES))
    ) {
      await image.body?.cancel();
      return errorResponse(502, "IMAGE_UNAVAILABLE", "Image unavailable");
    }

    const bytes = await readBoundedBytes(image.body, MAX_IMAGE_BYTES);
    if (!bytes) {
      return errorResponse(502, "IMAGE_UNAVAILABLE", "Image unavailable");
    }

    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "Content-Type": type,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return errorResponse(503, "IMAGE_UNAVAILABLE", "Image unavailable");
  }
}
