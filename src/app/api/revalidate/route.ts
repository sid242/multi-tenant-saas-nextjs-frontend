import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getEnv } from "@/lib/server/env";

const bodySchema = z.object({
  tags: z
    .array(z.enum(["blog", "faqs"]))
    .min(1)
    .max(10),
});

function matchesSecret(provided: string | null, expected: string): boolean {
  if (!provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const secret = request.headers.get("x-bff-secret");
  if (!matchesSecret(secret, getEnv().BFF_SHARED_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid tags" }, { status: 400 });
  }

  for (const tag of parsed.data.tags) {
    revalidateTag(tag, { expire: 0 });
  }

  return NextResponse.json({ revalidated: parsed.data.tags });
}
