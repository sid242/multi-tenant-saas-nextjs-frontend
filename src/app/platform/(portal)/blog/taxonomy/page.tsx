import { cookies } from "next/headers";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { TaxonomyManager } from "@/features/blog-admin";
import type { Term } from "@/features/blog-admin/taxonomy";
import { PLATFORM_STAFF_COOKIE } from "@/lib/auth/constants";
import { backendJson, getServerQueryClient } from "@/lib/query/server";

export default async function Page() {
  const cookieStore = await cookies();
  const token = cookieStore.get(PLATFORM_STAFF_COOKIE)?.value;
  const queryClient = getServerQueryClient();

  if (token) {
    await queryClient
      .prefetchQuery({
        queryKey: ["blog-admin", "categories", 1],
        queryFn: () => backendJson<Term[]>("/platform/blog/categories?page=1&limit=50", token),
      })
      .catch(() => {});
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <TaxonomyManager />
    </HydrationBoundary>
  );
}
