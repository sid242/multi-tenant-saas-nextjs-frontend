"use client";

import * as React from "react";

import { clientCookie, clientStorage } from "@/lib/storage";
import { useUiStore } from "@/lib/stores/ui-store";

/** Restores persisted zustand stores after hydration (they use skipHydration to avoid SSR mismatches). */
export function StoreHydrator() {
  React.useEffect(() => {
    void useUiStore.persist.rehydrate();

    // One-time legacy storage & cookie cleanup
    clientStorage.removeItem("active-tenant-id");
    clientStorage.removeItem("tenant-storage");
    clientCookie.remove("active_tenant_id");
  }, []);
  return null;
}
