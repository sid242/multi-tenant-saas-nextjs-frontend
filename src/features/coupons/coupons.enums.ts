import { toEnum } from "@/lib/to-enum";

import { COUPON_STATUSES, COUPON_TYPES } from "./coupons.constants";

export const COUPON_TYPE = toEnum(COUPON_TYPES);
export const COUPON_STATUS = toEnum(COUPON_STATUSES);
