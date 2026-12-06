import { queryOptions } from "@tanstack/react-query";

import { getPost, listPosts } from "./api";
import { blogKeys } from "./keys";

export const postsOptions = (page: number, filters: Record<string, string> = {}) =>
  queryOptions({
    queryKey: [...blogKeys.list(page), filters],
    queryFn: ({ signal }) => listPosts(page, signal, filters),
  });
export const postOptions = (id: string) =>
  queryOptions({
    queryKey: blogKeys.detail(id),
    queryFn: ({ signal }) => getPost(id, signal),
    enabled: Boolean(id),
  });
