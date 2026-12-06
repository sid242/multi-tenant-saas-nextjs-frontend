import { NextResponse, type NextRequest } from "next/server";

import { PLATFORM_STAFF_COOKIE } from "@/lib/auth/constants";
import { backendFetch } from "@/lib/server/backend";
import { errorResponse } from "@/lib/server/response";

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
    if (response.status !== 302 || !location)
      return errorResponse(
        response.status === 404 ? 404 : 503,
        "IMAGE_UNAVAILABLE",
        "Image unavailable",
      ); // The location comes exclusively from our authenticated backend's S3 signer.
    const image = await fetch(location, { redirect: "error", signal: AbortSignal.timeout(15000) });
    const type = image.headers.get("content-type")?.split(";")[0];
    const length = Number(image.headers.get("content-length"));
    if (
      !image.ok ||
      !image.body ||
      !type ||
      !["image/png", "image/jpeg"].includes(type) ||
      !Number.isFinite(length) ||
      length <= 0 ||
      length > 5 * 1024 * 1024
    )
      return errorResponse(502, "IMAGE_UNAVAILABLE", "Image unavailable");
    return new NextResponse(image.body, {
      headers: {
        "Content-Type": type,
        "Content-Length": String(length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return errorResponse(503, "IMAGE_UNAVAILABLE", "Image unavailable");
  }
}
