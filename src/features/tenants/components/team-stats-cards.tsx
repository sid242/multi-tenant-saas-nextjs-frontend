import { ShieldIcon, UserCheckIcon, UsersIcon } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";

interface TeamStatsCardsProps {
  totalMembers: number;
  activeMembers: number;
}

/** Renders the team stats cards component. */
export function TeamStatsCards({ totalMembers, activeMembers }: TeamStatsCardsProps) {
  const pendingOrInvited = Math.max(0, (totalMembers ?? 0) - (activeMembers ?? 0));

  return (
    <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Card className="border-border/60 min-w-0 shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription className="text-xs font-medium">Total Members</CardDescription>
          <div className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
            <UsersIcon className="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalMembers ?? 0}</div>
          <Typography variant="help" className="mt-1">
            Assigned to active workspace
          </Typography>
        </CardContent>
      </Card>

      <Card className="border-border/60 min-w-0 shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription className="text-xs font-medium">Active Status</CardDescription>
          <div className="bg-success/10 text-success flex size-8 items-center justify-center rounded-lg">
            <UserCheckIcon className="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{activeMembers ?? 0} Active</div>
          <Typography variant="help" className="mt-1">
            {pendingOrInvited} pending or invited
          </Typography>
        </CardContent>
      </Card>

      <Card className="border-border/60 min-w-0 shadow-xs sm:col-span-2 lg:col-span-1">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription className="text-xs font-medium">RBAC Security</CardDescription>
          <div className="bg-info/10 text-info flex size-8 items-center justify-center rounded-lg">
            <ShieldIcon className="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">Dynamic RBAC</div>
          <Typography variant="help" className="mt-1">
            Role-scoped token validation
          </Typography>
        </CardContent>
      </Card>
    </div>
  );
}
