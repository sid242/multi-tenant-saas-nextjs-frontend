import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { GeoDataTable, PlatformPermissionGate } from "@/features/platform";

export const metadata = {
  title: "Geo Reference Data | Internal Console",
  description:
    "Read-only browser for countries, states, districts, subdistricts, cities, villages, and PIN codes.",
};

/** Renders the platform geo reference data page component. */
export default function PlatformGeoPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.GEO_READ}>
      <GeoDataTable />
    </PlatformPermissionGate>
  );
}
