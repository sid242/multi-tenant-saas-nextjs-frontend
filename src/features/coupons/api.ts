import { z } from "zod";

import { api } from "@/lib/api/http";

import { couponPreviewSchema, couponSchema, redemptionSchema, type CouponInput } from "./schemas";

export async function getCoupons(search = "", page = 1, signal?: AbortSignal) {
  return z.object({ coupons: z.array(couponSchema), total: z.number() }).parse(
    await api.get(`/platform/coupons?search=${encodeURIComponent(search)}&page=${page}`, {
      signal,
    }),
  );
}
export async function getCoupon(id: string, signal?: AbortSignal) {
  return couponSchema.parse(await api.get(`/platform/coupons/${id}`, { signal }));
}
export async function saveCoupon(input: CouponInput, id?: string) {
  return couponSchema.parse(
    id
      ? await api.patch(`/platform/coupons/${id}`, input)
      : await api.post("/platform/coupons", input),
  );
}
export async function deleteCoupon(id: string) {
  return api.delete(`/platform/coupons/${id}`);
}
export async function getRedemptions(id: string, signal?: AbortSignal) {
  return z
    .array(redemptionSchema)
    .parse(await api.get(`/platform/coupons/${id}/redemptions`, { signal }));
}
export async function previewCoupon(input: {
  code: string;
  planKey: string;
  billingInterval: "MONTHLY" | "ANNUAL";
}) {
  return couponPreviewSchema.parse(await api.post("/billing/coupons/validate", input));
}
