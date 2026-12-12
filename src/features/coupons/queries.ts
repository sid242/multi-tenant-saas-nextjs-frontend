import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import * as api from "./api";
import { couponKeys } from "./keys";
import type { CouponInput } from "./schemas";

export const couponsQueryOptions = (search = "", page = 1) =>
  queryOptions({
    queryKey: couponKeys.list(search, page),
    queryFn: ({ signal }) => api.getCoupons(search, page, signal),
  });
export function useCoupons(search = "", page = 1) {
  return useQuery(couponsQueryOptions(search, page));
}
export function useCoupon(id?: string) {
  return useQuery({
    queryKey: couponKeys.detail(id ?? ""),
    queryFn: ({ signal }) => {
      if (!id) throw new Error("Coupon ID required");
      return api.getCoupon(id, signal);
    },
    enabled: Boolean(id),
  });
}
export function useCouponHistory(id?: string) {
  return useQuery({
    queryKey: couponKeys.history(id ?? ""),
    queryFn: ({ signal }) => {
      if (!id) throw new Error("Coupon ID required");
      return api.getRedemptions(id, signal);
    },
    enabled: Boolean(id),
  });
}
export function useSaveCoupon(id?: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CouponInput) => api.saveCoupon(input, id),
    onSuccess: () => client.invalidateQueries({ queryKey: couponKeys.all }),
  });
}
export function useDeleteCoupon() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: api.deleteCoupon,
    onSuccess: () => client.invalidateQueries({ queryKey: couponKeys.all }),
  });
}
export function useCouponPreview() {
  return useMutation({ mutationFn: api.previewCoupon });
}
