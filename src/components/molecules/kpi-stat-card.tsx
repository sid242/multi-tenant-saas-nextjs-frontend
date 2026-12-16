import { type ReactNode } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";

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
        <Typography variant="h2" as="p" className="tabular-nums">
          {value}
        </Typography>
        {detail && (
          <Typography variant="help" as="div" className="tabular-nums">
            {detail}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
