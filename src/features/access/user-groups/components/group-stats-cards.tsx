import { FolderCheck, Folders, Lock, Users } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

interface GroupStatsCardsProps {
  totalGroups: number;
  activeGroups: number;
  totalMembers: number;
  scope: "TENANT" | "PLATFORM";
}

/** Renders the group stats cards component. */
export function GroupStatsCards({
  totalGroups,
  activeGroups,
  totalMembers,
  scope,
}: GroupStatsCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card className="border-border/80 bg-card/60 rounded-2xl shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription className="font-mono text-xs uppercase">Total Groups</CardDescription>
          <div className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
            <Folders className="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalGroups ?? 0}</div>
          <p className="text-muted-foreground mt-1 text-xs">
            {activeGroups ?? 0} active, {Math.max(0, (totalGroups ?? 0) - (activeGroups ?? 0))}{" "}
            archived
          </p>
        </CardContent>
      </Card>

      <Card className="border-border/80 bg-card/60 rounded-2xl shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription className="text-success dark:text-success font-mono text-xs uppercase">
            Active Groups
          </CardDescription>
          <div className="bg-success/10 text-success dark:text-success flex size-8 items-center justify-center rounded-lg">
            <FolderCheck className="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{activeGroups ?? 0}</div>
          <p className="text-muted-foreground mt-1 text-xs">Available for assignment</p>
        </CardContent>
      </Card>

      <Card className="border-border/80 bg-card/60 rounded-2xl shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription className="text-info dark:text-info font-mono text-xs uppercase">
            Assigned Members
          </CardDescription>
          <div className="bg-info/10 text-info dark:text-info flex size-8 items-center justify-center rounded-lg">
            <Users className="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalMembers ?? 0}</div>
          <p className="text-muted-foreground mt-1 text-xs">Total group memberships</p>
        </CardContent>
      </Card>

      <Card className="border-border/80 bg-card/60 rounded-2xl shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription className="text-warning dark:text-warning font-mono text-xs uppercase">
            Scope & Governance
          </CardDescription>
          <div className="bg-warning/10 text-warning dark:text-warning flex size-8 items-center justify-center rounded-lg">
            <Lock className="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {scope === "PLATFORM" ? "Platform Staff" : "Tenant Scoped"}
          </div>
          <p className="text-muted-foreground mt-1 text-xs">
            {scope === "PLATFORM"
              ? "Internal operator isolation"
              : "Cross-tenant isolation enforced"}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
