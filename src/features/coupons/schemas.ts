import { z } from "zod";

import { COUPON_TYPES } from "./coupons.constants";

export const couponSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  type: z.enum(COUPON_TYPES),
  percentOff: z.number().nullable(),
  amountOffMinor: z.number().nullable(),
  currency: z.string().nullable(),
  maxDiscountMinor: z.number().nullable(),
  maxRedemptions: z.number().nullable(),
  redeemedCount: z.number(),
  firstPurchaseOnly: z.boolean(),
  isActive: z.boolean(),
  version: z.number(),
  validFrom: z.string().nullable(),
  validUntil: z.string().nullable(),
  allowedPlanKeys: z.array(z.string()).nullable(),
  allowedIntervals: z.array(z.string()).nullable(),
});
export type Coupon = z.infer<typeof couponSchema>;
export const couponFormSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,32}$/)
      .or(z.literal("")),
    name: z.string().trim().min(2, "Internal name must be at least 2 characters"),
    type: z.enum(["PERCENT", "FIXED_AMOUNT"]),
    value: z.number().int().positive(),
    currency: z.string().length(3),
    maxRedemptions: z.string(),
    maxDiscountMinor: z.string(),
    validFrom: z.string(),
    validUntil: z.string(),
    allowedPlanKeys: z.array(z.string()),
    allowedIntervals: z.array(z.string()),
    firstPurchaseOnly: z.boolean(),
    isActive: z.boolean(),
  })
  .superRefine((v, c) => {
    if (v.type === "PERCENT" && v.value > 100)
      c.addIssue({ code: "custom", path: ["value"], message: "Maximum is 100%" });
    if (v.type === "PERCENT" && v.value === 100 && !v.maxRedemptions)
      c.addIssue({
        code: "custom",
        path: ["maxRedemptions"],
        message: "A usage limit is required",
      });
  });
export type CouponFormInput = z.infer<typeof couponFormSchema>;
export type CouponInput = {
  code?: string;
  name: string;
  type: "PERCENT" | "FIXED_AMOUNT";
  percentOff?: number | null;
  amountOffMinor?: number | null;
  currency?: string | null;
  maxRedemptions?: number | null;
  maxDiscountMinor?: number | null;
  validFrom?: string | null;
  validUntil?: string | null;
  allowedPlanKeys?: string[] | null;
  allowedIntervals?: string[] | null;
  firstPurchaseOnly?: boolean;
  isActive?: boolean;
};
export const couponPreviewSchema = z.object({
  valid: z.boolean(),
  message: z.string().optional(),
  originalAmountMinor: z.number().optional(),
  discountMinor: z.number().optional(),
  finalAmountMinor: z.number().optional(),
});
export type CouponPreview = z.infer<typeof couponPreviewSchema>;
export const redemptionSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  tenantName: z.string().nullable().optional(),
  tenantSlug: z.string().nullable().optional(),
  status: z.string(),
  discountMinor: z.number(),
  finalAmountMinor: z.number(),
  createdAt: z.string(),
});
