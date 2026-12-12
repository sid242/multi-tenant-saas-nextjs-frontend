import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { CouponFormPage } from "@/features/coupons";
import { PlatformPermissionGate } from "@/features/platform";

export default async function CouponPage({ params }: { params: Promise<{ id?: string }> }) {
  const { id } = await params;
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.COUPONS_UPDATE}>
      <CouponFormPage couponId={id} />
    </PlatformPermissionGate>
  );
}
