export const couponKeys = {
  all: ["coupons"] as const,
  list: (search: string, page: number) => ["coupons", "list", search, page] as const,
  detail: (id: string) => ["coupons", "detail", id] as const,
  history: (id: string) => ["coupons", "history", id] as const,
};
