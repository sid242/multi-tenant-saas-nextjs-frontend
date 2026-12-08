import "server-only";

import { cache } from "react";
import { QueryClient } from "@tanstack/react-query";

import { backendFetch } from "@/lib/server/backend";

/**
 * Per-request QueryClient for server components: prefetch here, hand the result to the browser with
 * <HydrationBoundary state={dehydrate(queryClient)}>, and the client's useQuery finds the data already cached
 * (no loading spinner, no duplicate request). `cache()` scopes it to one request, so nothing is shared between users.
 */
export const getServerQueryClient = cache(
  () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: false } } }),
);

/**
 * Server-side JSON fetcher that unwraps the `{ data }` API envelope to match client `api.get()`.
 */
export async function backendJson<T>(path: string, token?: string | null): Promise<T> {
  const res = await backendFetch(path, { token });
  if (!res.ok) throw new Error(`Backend request failed: ${res.status}`);
  const body = (await res.json()) as { data?: T } | T;
  if (typeof body === "object" && body !== null && "data" in body) {
    return (body as { data: T }).data;
  }
  return body as T;
}
