import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { CouponFormPage } from "@/features/coupons";
import { PlatformPermissionGate } from "@/features/platform";

export default function CouponPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.COUPONS_CREATE}>
      <CouponFormPage />
    </PlatformPermissionGate>
  );
}
