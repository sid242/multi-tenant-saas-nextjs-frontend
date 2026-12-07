import { type ReactNode } from "react";

import { EmptyState } from "@/components/molecules/empty-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function ChartCard({
  title,
  description,
  controls,
  children,
  loading,
}: {
  title: string;
  description: string;
  controls?: ReactNode;
  children?: ReactNode;
  loading?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {controls}
      </CardHeader>
      <CardContent aria-busy={loading}>
        {loading ? (
          <Skeleton className="h-44 w-full" />
        ) : (
          (children ?? <EmptyState title="No measurements available" />)
        )}
      </CardContent>
    </Card>
  );
}
