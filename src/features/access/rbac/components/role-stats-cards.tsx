import { KeyRoundIcon, LockIcon, ShieldCheckIcon } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

interface RoleStatsCardsProps {
  rolesCount: number;
  customRolesCount: number;
  scopesCount: number;
  modulesCount: number;
}

/** Renders the role stats cards component. */
export function RoleStatsCards({
  rolesCount,
  customRolesCount,
  scopesCount,
  modulesCount,
}: RoleStatsCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Card className="border-border/80 bg-card/60 rounded-2xl shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription className="font-mono text-xs uppercase">
            Configured Roles
          </CardDescription>
          <div className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
            <ShieldCheckIcon className="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {rolesCount ?? 0} {(rolesCount ?? 0) === 1 ? "Role" : "Roles"}
          </div>
          <p className="text-muted-foreground mt-1 text-xs">
            {customRolesCount ?? 0} custom workspace{" "}
            {(customRolesCount ?? 0) === 1 ? "role" : "roles"}
          </p>
        </CardContent>
      </Card>

      <Card className="border-border/80 bg-card/60 rounded-2xl shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription className="text-warning dark:text-warning font-mono text-xs uppercase">
            Available Scopes
          </CardDescription>
          <div className="bg-warning/10 text-warning dark:text-warning flex size-8 items-center justify-center rounded-lg">
            <KeyRoundIcon className="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {scopesCount ?? 0} {(scopesCount ?? 0) === 1 ? "Scope" : "Scopes"}
          </div>
          <p className="text-muted-foreground mt-1 text-xs">
            Organized across {modulesCount ?? 0} application{" "}
            {(modulesCount ?? 0) === 1 ? "module" : "modules"}
          </p>
        </CardContent>
      </Card>

      <Card className="border-border/80 bg-card/60 rounded-2xl shadow-xs sm:col-span-2 lg:col-span-1">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription className="text-success dark:text-success font-mono text-xs uppercase">
            RBAC Security
          </CardDescription>
          <div className="bg-success/10 text-success dark:text-success flex size-8 items-center justify-center rounded-lg">
            <LockIcon className="size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">Dynamic RBAC</div>
          <p className="text-muted-foreground mt-1 text-xs">Real-time token scope verification</p>
        </CardContent>
      </Card>
    </div>
  );
}
