"use client";

import { clientCookie } from "@/lib/storage";

// Replaces the root layout when it crashes, so it must render its own <html>/<body> and avoid providers.
/** Renders the global error component. */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isHi = clientCookie.get("app_locale") === "hi";
  const locale = isHi ? "hi" : "en";

  return (
    <html lang={locale}>
      <body
        style={{
          fontFamily: 'system-ui, "Noto Sans Devanagari", "Noto Sans Tamil", sans-serif',
          display: "grid",
          placeItems: "center",
          minHeight: "100vh",
          margin: 0,
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 24, marginBottom: 8 }}>Something went wrong</h1>
          <p style={{ color: "GrayText", marginBottom: 16 }}>
            The application hit an unexpected error.
          </p>
          <button
            onClick={reset}
            style={{
              padding: "8px 16px",
              borderRadius: 6,
              border: "1px solid #ccc",
              cursor: "pointer",
            }}
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
