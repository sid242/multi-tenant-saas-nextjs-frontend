export const blogKeys = {
  all: ["blog-admin"] as const,
  list: (page: number) => ["blog-admin", "list", page] as const,
  detail: (id: string) => ["blog-admin", "detail", id] as const,
};
