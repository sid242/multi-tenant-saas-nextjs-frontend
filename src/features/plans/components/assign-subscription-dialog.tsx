"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { PLATFORM_ROUTES } from "@/config/routes";

/** Compatibility redirect for callers of the former large dialog. */
export function AssignSubscriptionDialog({
  open,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenantId?: string;
  tenantName?: string;
}) {
  const router = useRouter();
  useEffect(() => {
    if (open) router.push(PLATFORM_ROUTES.SUBSCRIPTION_GRANT);
  }, [open, router]);
  return null;
}
