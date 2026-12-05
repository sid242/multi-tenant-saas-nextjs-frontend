import type { NextRequest } from "next/server";

import { handleImpersonateRequest } from "@/lib/server/impersonation";

export const dynamic = "force-dynamic";

/**
 * Handles post.
 */
export async function POST(req: NextRequest) {
  return handleImpersonateRequest(req);
}
