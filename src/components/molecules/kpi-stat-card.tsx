import { type ReactNode } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function KpiStatCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <Card className="gap-2 py-4">
      <CardHeader className="px-4">
        <CardTitle className="text-muted-foreground text-sm font-medium">{label}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1 px-4">
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        {detail && <div className="text-muted-foreground text-xs tabular-nums">{detail}</div>}
      </CardContent>
    </Card>
  );
}
