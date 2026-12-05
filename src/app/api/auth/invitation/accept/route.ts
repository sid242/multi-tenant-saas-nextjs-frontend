import type { NextRequest } from "next/server";

import { handleCredentials } from "@/lib/server/credentials";

export const dynamic = "force-dynamic";

/**
 * Handles post.
 */
export const POST = (req: NextRequest) => handleCredentials(req, "/tenants/invitations/accept");
