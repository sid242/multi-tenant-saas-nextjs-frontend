import { Typography } from "@/components/ui/typography";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformPermissionGate, PlatformPoliciesTable } from "@/features/platform";

export const metadata = {
  title: "Platform PBAC Policies | Internal Console",
  description:
    "Author and govern attribute-based access control policies across platform operations.",
};

/** Renders the platform policies page component. */
export default function PlatformPoliciesPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.ROLES_READ}>
      <div className="space-y-6">
        <div>
          <Typography variant="h1" className="text-2xl font-bold tracking-tight lg:text-2xl">
            Platform Access Policies
          </Typography>
          <Typography variant="muted">
            Configure dynamic Policy-Based Access Control (PBAC) rules and attribute constraints
            enforced across platform operator workflows.
          </Typography>
        </div>
        <PlatformPoliciesTable />
      </div>
    </PlatformPermissionGate>
  );
}
