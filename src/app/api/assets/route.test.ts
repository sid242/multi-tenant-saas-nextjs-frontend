import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { backendFetch } from "@/lib/server/backend";

import { GET } from "./route";

vi.mock("@/lib/server/backend", () => ({ backendFetch: vi.fn() }));

function streamFromBytes(bytes: Uint8Array) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
}

describe("Public Asset Route Handler (/api/assets)", () => {
  const mockedBackendFetch = vi.mocked(backendFetch);
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    mockedBackendFetch.mockReset();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("rejects disallowed or traversal keys with 404", async () => {
    for (const key of [
      "",
      "files/secret.pdf",
      "avatars/../secret.png",
      "tenants/t1/private/doc.png",
    ]) {
      const req = new NextRequest(
        `http://localhost:3001/api/assets?key=${encodeURIComponent(key)}`,
      );
      const res = await GET(req);
      expect(res.status).toBe(404);
    }
    expect(mockedBackendFetch).not.toHaveBeenCalled();
  });

  it("streams platform avatar PNG from backend presigned redirect", async () => {
    const key = "avatars/platform/staff-1/12345-avatar.png";
    const payload = new Uint8Array([137, 80, 78, 71]);
    mockedBackendFetch.mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { location: `https://s3.example.com/bucket/${key}` },
      }),
    );
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(streamFromBytes(payload), {
        status: 200,
        headers: { "content-type": "image/png", "content-length": String(payload.byteLength) },
      }),
    ) as unknown as typeof fetch;

    const req = new NextRequest(`http://localhost:3001/api/assets?key=${encodeURIComponent(key)}`);
    const res = await GET(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(payload);
    expect(mockedBackendFetch).toHaveBeenCalledWith(
      `/public/assets?key=${encodeURIComponent(key)}`,
      {
        redirect: "manual",
      },
    );
  });

  it("adds sandbox CSP header when serving SVG branding assets", async () => {
    const key = "tenants/tenant-1/branding/logo-123.svg";
    const payload = new Uint8Array([60, 115, 118, 103, 62]);
    mockedBackendFetch.mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { location: `https://s3.example.com/bucket/${key}` },
      }),
    );
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(streamFromBytes(payload), {
        status: 200,
        headers: { "content-type": "image/svg+xml" },
      }),
    ) as unknown as typeof fetch;

    const req = new NextRequest(`http://localhost:3001/api/assets?key=${encodeURIComponent(key)}`);
    const res = await GET(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("content-security-policy")).toBe(
      "default-src 'none'; style-src 'unsafe-inline'",
    );
  });
});
