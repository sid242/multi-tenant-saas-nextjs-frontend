import { cookies } from "next/headers";

import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/auth/constants";

import { PricingClient } from "./pricing-client";

/** Server wrapper that checks session cookies cleanly before gating workspace upgrade links. */
export default async function PricingPage() {
  const cookieStore = await cookies();
  const hasSession = cookieStore.has(ACCESS_COOKIE) || cookieStore.has(REFRESH_COOKIE);
  return <PricingClient hasSession={hasSession} />;
}
