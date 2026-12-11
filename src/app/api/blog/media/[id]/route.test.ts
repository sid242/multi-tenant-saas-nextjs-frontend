import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PLATFORM_STAFF_COOKIE } from "@/lib/auth/constants";
import { backendFetch } from "@/lib/server/backend";

import { GET } from "./route";

vi.mock("@/lib/server/backend", () => ({ backendFetch: vi.fn() }));

const VALID_ID = "11111111-1111-4111-8111-111111111111";

function streamFromBytes(bytes: Uint8Array) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
}

describe("Blog Media Route Handler (/api/blog/media/[id])", () => {
  const mockedBackendFetch = vi.mocked(backendFetch);
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    mockedBackendFetch.mockReset();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("returns 401 for preview requests without staff cookie", async () => {
    const req = new NextRequest(`http://localhost:3001/api/blog/media/${VALID_ID}?preview=1`);
    const res = await GET(req, { params: Promise.resolve({ id: VALID_ID }) });
    expect(res.status).toBe(401);
    expect(mockedBackendFetch).not.toHaveBeenCalled();
  });

  it("streams public PNG image with Content-Length", async () => {
    const payload = new Uint8Array([137, 80, 78, 71]);
    mockedBackendFetch.mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { location: "https://s3.example.com/blog/verified/test.png" },
      }),
    );
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(streamFromBytes(payload), {
        status: 200,
        headers: { "content-type": "image/png", "content-length": String(payload.byteLength) },
      }),
    ) as unknown as typeof fetch;

    const req = new NextRequest(`http://localhost:3001/api/blog/media/${VALID_ID}`);
    const res = await GET(req, { params: Promise.resolve({ id: VALID_ID }) });

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("content-length")).toBe(String(payload.byteLength));
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(payload);
    expect(mockedBackendFetch).toHaveBeenCalledWith(`/public/blog/media/${VALID_ID}`, {
      token: undefined,
      redirect: "manual",
    });
  });

  it("streams preview WebP image even when upstream omits Content-Length", async () => {
    const payload = new Uint8Array([82, 73, 70, 70]);
    mockedBackendFetch.mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { location: "https://s3.example.com/blog/verified/test.webp" },
      }),
    );
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(streamFromBytes(payload), {
        status: 200,
        headers: { "content-type": "image/webp; charset=binary" },
      }),
    ) as unknown as typeof fetch;

    const req = new NextRequest(`http://localhost:3001/api/blog/media/${VALID_ID}?preview=1`, {
      headers: { cookie: `${PLATFORM_STAFF_COOKIE}=staff-token` },
    });
    const res = await GET(req, { params: Promise.resolve({ id: VALID_ID }) });

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/webp");
    expect(res.headers.get("content-length")).toBe(String(payload.byteLength));
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(payload);
    expect(mockedBackendFetch).toHaveBeenCalledWith(`/platform/blog/media/${VALID_ID}/preview`, {
      token: "staff-token",
      redirect: "manual",
    });
  });

  it("rejects disallowed image content types with 502", async () => {
    mockedBackendFetch.mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { location: "https://s3.example.com/blog/verified/test.svg" },
      }),
    );
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(streamFromBytes(new Uint8Array([60, 115, 118, 103])), {
        status: 200,
        headers: { "content-type": "image/svg+xml", "content-length": "4" },
      }),
    ) as unknown as typeof fetch;

    const req = new NextRequest(`http://localhost:3001/api/blog/media/${VALID_ID}`);
    const res = await GET(req, { params: Promise.resolve({ id: VALID_ID }) });
    expect(res.status).toBe(502);
  });

  it("rejects images exceeding 5 MB even when Content-Length is omitted", async () => {
    const oversized = new Uint8Array(5 * 1024 * 1024 + 1);
    mockedBackendFetch.mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { location: "https://s3.example.com/blog/verified/big.png" },
      }),
    );
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(streamFromBytes(oversized), {
        status: 200,
        headers: { "content-type": "image/png" },
      }),
    ) as unknown as typeof fetch;

    const req = new NextRequest(`http://localhost:3001/api/blog/media/${VALID_ID}`);
    const res = await GET(req, { params: Promise.resolve({ id: VALID_ID }) });
    expect(res.status).toBe(502);
  });
});
