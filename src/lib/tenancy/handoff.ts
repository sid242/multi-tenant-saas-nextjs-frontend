import { ROUTES, TENANT_PATHS } from "@/config/routes";
import { safeNextPath } from "@/lib/auth/paths";
import { clientCookie } from "@/lib/storage";

import { classifyHost } from "./host";

export interface InitiateHandoffParams {
  tenantId: string;
  targetHost: string;
  next?: string;
}

/**
 * Sets workspace context cookie for legacy redirects.
 */
export function setWorkspaceContextCookie(slug: string): void {
  if (typeof document === "undefined" || !slug) return;
  clientCookie.set("ctx_slug", slug, { maxAge: 2592000 });
}

/**
 * Initiates a cross-domain session handoff via the BFF handoff-start endpoint.
 * Returns the target handoff URL or null if failed.
 */
export async function initiateSessionHandoff({
  tenantId,
  targetHost,
  next,
}: InitiateHandoffParams): Promise<string | null> {
  try {
    const res = await fetch("/api/auth/handoff-start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId,
        targetHost,
        next,
      }),
    });
    const data = await res?.json?.().catch(() => null);
    return res?.ok && data?.handoffUrl ? (data.handoffUrl as string) : null;
  } catch {
    return null;
  }
}

/**
 * Shared helper to navigate to workspace on same host or initiate cross-domain handoff.
 */
export async function switchWorkspaceOrHandoff({
  tenant,
  currentHost,
  next,
  onLocalNavigate,
}: {
  tenant: { id: string; slug: string; canonicalBase?: string };
  currentHost?: string;
  next?: string;
  onLocalNavigate?: (destination: string) => void;
}): Promise<void> {
  const host = (currentHost ?? window.location.host).toLowerCase();
  const canonical = tenant.canonicalBase ? new URL(tenant.canonicalBase) : undefined;
  const dashboard = ROUTES.tenant(tenant.slug).DASHBOARD;
  const canonicalPath = canonical?.pathname.replace(/\/+$/, "") ?? "";
  const destination = safeNextPath(
    next,
    canonical ? canonicalPath + TENANT_PATHS.DASHBOARD : dashboard,
  );
  const localPathMode = Boolean(canonicalPath) && classifyHost(host).classification === "platform";

  if (canonical && canonical.host.toLowerCase() !== host && !localPathMode) {
    const handoffUrl = await initiateSessionHandoff({
      tenantId: tenant.id,
      targetHost: canonical.host,
      next: destination,
    });
    if (!handoffUrl || new URL(handoffUrl).origin !== canonical.origin) {
      throw new Error("Could not hand off to the workspace");
    }
    window.location.assign(handoffUrl);
    return;
  }

  setWorkspaceContextCookie(tenant.slug);
  onLocalNavigate?.(destination);
}
