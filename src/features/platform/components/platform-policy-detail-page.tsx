"use client";

import Link from "next/link";
import { ArrowLeftIcon, Edit2Icon, ShieldCheckIcon } from "lucide-react";

import { ErrorState } from "@/components/molecules/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { PLATFORM_ROUTES } from "@/config/routes";
import { formatDateTime } from "@/lib/date";

import { usePlatformPolicy } from "../queries";
import { PlatformPolicyDryRunCard } from "./platform-policy-dry-run-card";

interface PlatformPolicyDetailPageProps {
  policyId: string;
}

/** Displays read-only metadata, condition tree, and dry-run tester for a platform access policy. */
export function PlatformPolicyDetailPage({ policyId }: PlatformPolicyDetailPageProps) {
  const { data: policy, isLoading, isError, refetch } = usePlatformPolicy(policyId);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !policy) {
    return (
      <ErrorState
        message="This platform access policy may have been deleted or could not be loaded."
        onRetry={() => void refetch()}
      />
    );
  }

  const conditionsJson = JSON.stringify(policy.conditions ?? {}, null, 2);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Button variant="ghost" size="sm" asChild className="text-muted-foreground mb-2 h-8 px-2">
            <Link href={PLATFORM_ROUTES.POLICIES}>
              <ArrowLeftIcon className="mr-1.5 h-3.5 w-3.5" />
              Back to Platform Policies
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-2.5">
            <Typography variant="h1">{policy.name}</Typography>
            <Badge variant={policy.effect === "allow" ? "default" : "destructive"}>
              {policy.effect.toUpperCase()}
            </Badge>
            <Badge variant={policy.isActive ? "secondary" : "outline"}>
              {policy.isActive ? "Active" : "Disabled"}
            </Badge>
          </div>
          {policy.description ? (
            <Typography variant="muted" className="mt-1">
              {policy.description}
            </Typography>
          ) : null}
        </div>

        <Button asChild className="gap-2">
          <Link href={PLATFORM_ROUTES.POLICY_EDIT(policy.id)}>
            <Edit2Icon className="h-4 w-4" />
            Edit Policy
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="border-border/80 shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <ShieldCheckIcon className="text-primary h-4 w-4" />
              Policy Rule Definition
            </CardTitle>
            <CardDescription className="text-xs">
              Target platform resource, action scope, priority, and JSON condition tree.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Typography variant="help">Resource</Typography>
                <Typography variant="p" className="font-mono font-medium">
                  {policy.resource}
                </Typography>
              </div>
              <div>
                <Typography variant="help">Action</Typography>
                <Typography variant="p" className="font-mono font-medium">
                  {policy.action}
                </Typography>
              </div>
              <div>
                <Typography variant="help">Priority</Typography>
                <Typography variant="p" className="font-mono font-medium">
                  {policy.priority}
                </Typography>
              </div>
              <div>
                <Typography variant="help">Last Updated</Typography>
                <Typography variant="p">{formatDateTime(policy.updatedAt)}</Typography>
              </div>
            </div>

            <div className="space-y-1.5 border-t pt-3">
              <Typography variant="help">Condition Expression (JSON)</Typography>
              <pre className="bg-muted overflow-x-auto rounded-lg border p-3 font-mono text-xs">
                {conditionsJson}
              </pre>
            </div>
          </CardContent>
        </Card>

        <PlatformPolicyDryRunCard
          resource={policy.resource}
          action={policy.action}
          effect={policy.effect}
          conditions={policy.conditions}
          policyId={policy.id}
        />
      </div>
    </div>
  );
}
