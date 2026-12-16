import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const ALLOWED_WORKERS = new Set(["editor", "html", "css", "json", "ts"]);
const ASSETS_DIR = path.join(process.cwd(), "node_modules", "monaco-editor", "min", "vs", "assets");

/**
 * Serves prebuilt same-origin Monaco web worker bundles so Next.js Turbopack
 * never emits unresolvable relative `blob:` worker module specifiers.
 */
export async function GET(_req: Request, context: { params: Promise<{ worker: string }> }) {
  const { worker } = await context.params;
  if (!ALLOWED_WORKERS.has(worker)) {
    return NextResponse.json({ error: "Worker not found" }, { status: 404 });
  }

  try {
    const entries = await readdir(ASSETS_DIR);
    const prefix = `${worker}.worker-`;
    const match = entries.find((name) => name.startsWith(prefix) && name.endsWith(".js"));
    if (!match) {
      return NextResponse.json({ error: "Worker bundle missing" }, { status: 404 });
    }

    const body = await readFile(path.join(ASSETS_DIR, match));
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "application/javascript; charset=utf-8",
        "Cache-Control": "public, max-age=86400, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to load worker" }, { status: 500 });
  }
}
