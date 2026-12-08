import { api } from "@/lib/api/http";

import { postSchema, type EditorValues } from "./schemas";

export async function listPosts(
  page: number,
  signal?: AbortSignal,
  filters: Record<string, string> = {},
) {
  return postSchema
    .array()
    .parse(
      await api.get<unknown>(
        `/platform/blog/posts?${new URLSearchParams({ page: String(page), limit: "20", ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== "all" && value !== "")) })}`,
        { signal },
      ),
    );
}
export async function getPost(id: string, signal?: AbortSignal) {
  return postSchema.parse(await api.get<unknown>(`/platform/blog/posts/${id}`, { signal }));
}
export async function savePost(values: EditorValues, existing?: { id: string; version: number }) {
  const { content, categorySelection, tagSelection, ...rest } = values;
  const body = {
    ...rest,
    authorId: !rest.authorId || rest.authorId === "none" ? null : rest.authorId,
    coverUrl: !rest.coverUrl || rest.coverUrl === "none" ? null : rest.coverUrl,
    categoryIds: Object.keys(categorySelection).filter((id) => categorySelection[id]),
    tagIds: Object.keys(tagSelection).filter((id) => tagSelection[id]),
    body: { html: content },
    ...(existing ? { version: existing.version } : {}),
  };
  return postSchema.parse(
    existing
      ? await api.patch<unknown>(`/platform/blog/posts/${existing.id}`, body)
      : await api.post<unknown>("/platform/blog/posts", body),
  );
}
export async function transitionPost(id: string, version: number, action: string) {
  return api.post<unknown>(`/platform/blog/posts/${id}/${action}`, { version });
}
