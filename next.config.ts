import type { NextConfig } from "next";

if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_SHOW_DEV_TOKENS === "true") {
  throw new Error("NEXT_PUBLIC_SHOW_DEV_TOKENS must not be enabled in production builds.");
}

function getAllowedDevOrigins(): string[] {
  const explicit = (process.env.ALLOWED_DEV_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  const origins = new Set<string>(explicit);
  for (const item of explicit) {
    if (!item.includes(":")) {
      origins.add(`${item}:3001`);
    }
  }

  // Fallback: extract hostname from SOCKET_URL if configured for LAN testing
  const socketUrl = process.env.SOCKET_URL ?? process.env.NEXT_PUBLIC_SOCKET_URL;
  if (socketUrl) {
    try {
      const parsed = new URL(socketUrl);
      if (parsed.hostname && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
        origins.add(parsed.hostname);
        origins.add(`${parsed.hostname}:3001`);
      }
    } catch {
      /* ignore invalid URL */
    }
  }

  return Array.from(origins);
}

const allowedDevOrigins = getAllowedDevOrigins();

const nextConfig: NextConfig = {
  // Self-contained server bundle => tiny Docker image (see Dockerfile).
  // Vercel manages Next.js build output natively and sets VERCEL=1.
  ...(process.env.VERCEL ? {} : { output: "standalone" }),
  outputFileTracingIncludes: {
    "/api/assets/monaco/[worker]": ["./node_modules/monaco-editor/min/vs/assets/**/*"],
  },
  // Preserve the listener origin (including 127.0.0.1) for internal tenant rewrites.
  skipProxyUrlNormalize: true,
  poweredByHeader: false,
  reactStrictMode: true,
  ...(allowedDevOrigins.length > 0 ? { allowedDevOrigins } : {}),
  // Static security headers. The per-request CSP (with nonce) is set in src/proxy.ts.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "X-Frame-Options", value: "DENY" }]
            : []),
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;
