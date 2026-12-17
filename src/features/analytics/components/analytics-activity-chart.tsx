"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { ErrorState } from "@/components/molecules/error-state";
import { ResponsiveFilterChips } from "@/components/molecules/responsive-filter-chips";
import { ChartCard } from "@/components/organisms/chart-card";
import { useActiveTenant } from "@/features/tenants";
import { ApiError } from "@/lib/api/errors";
import { api } from "@/lib/api/http";

const count = z.number().int().nonnegative();
const seriesSchema = z.object({
  points: z.array(
    z.object({
      date: z.iso.date(),
      activeMembers: count,
      filesUploaded: count.nullable(),
      apiRequests: count.nullable(),
      emailsSent: count.nullable(),
      whatsappMessages: count.nullable(),
    }),
  ),
});
const options = {
  activeMembers: "Active members",
  filesUploaded: "Files uploaded",
  apiRequests: "API requests",
  emailsSent: "Emails sent",
  whatsappMessages: "WhatsApp messages",
} as const;

const ranges = ["7d", "30d", "90d"] as const;
type Metric = keyof typeof options;
type Range = (typeof ranges)[number];

export function AnalyticsActivityChart() {
  const [selection, setSelection] = useState<{ range: Range; metric: Metric }>({
    range: "30d",
    metric: "activeMembers",
  });
  const { activeTenantId } = useActiveTenant();
  const { range, metric } = selection;
  const series = useQuery({
    queryKey: ["analytics", "timeseries", activeTenantId, range],
    enabled: Boolean(activeTenantId),
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await api.get<unknown>(
        `/tenants/${activeTenantId}/analytics/timeseries?range=${range}`,
        { signal },
      );
      return seriesSchema.parse(response);
    },
  });
  if (series.error instanceof ApiError && series.error.status === 404) return null;

  const points = series.data?.points ?? [];
  const available = (Object.keys(options) as Metric[]).filter((key) =>
    points.some((point) => point[key] !== null),
  );
  const current = available.includes(metric) ? metric : available[0];
  const bars = current
    ? points.flatMap((point) => {
        const value = point[current];
        return value === null ? [] : [{ date: point.date, value }];
      })
    : [];
  const maxValue = Math.max(1, ...bars.map((bar) => bar.value));

  const rangeControls = (
    <ResponsiveFilterChips
      label="Analytics date range"
      value={range}
      gap={4}
      onChange={(value) => setSelection((state) => ({ ...state, range: value as Range }))}
      options={ranges.map((value) => ({ value, label: `${value.slice(0, -1)} days` }))}
    />
  );
  return (
    <ChartCard
      title="Daily Activity"
      description="Counts by UTC day."
      controls={rangeControls}
      loading={series.isLoading}
    >
      {series.isError ? (
        <ErrorState
          message="Could not load daily activity."
          onRetry={() => void series.refetch()}
        />
      ) : current && bars.length > 0 ? (
        <div className="space-y-4">
          {current && (
            <ResponsiveFilterChips
              label="Activity metric"
              inactiveVariant="ghost"
              value={current}
              gap={4}
              onChange={(key) => setSelection((state) => ({ ...state, metric: key as Metric }))}
              options={available.map((key) => ({ value: key, label: options[key] }))}
            />
          )}
          <div className="flex items-stretch gap-2">
            <div
              aria-hidden="true"
              className="text-muted-foreground flex h-44 flex-col justify-between py-0.5 text-right text-xs tabular-nums"
            >
              <span>{bars.some((b) => b.value > 0) ? maxValue.toLocaleString() : "1"}</span>
              <span>0</span>
            </div>
            <div
              aria-hidden="true"
              className="border-border flex h-44 flex-1 items-end gap-0.5 border-b"
            >
              {bars.map(({ date, value }) => (
                <div
                  key={date}
                  title={date + ": " + value}
                  className="bg-chart-1 flex-1 rounded-t-xs"
                  style={{ height: (value / maxValue) * 100 + "%" }}
                />
              ))}
            </div>
          </div>
          {bars.every((b) => b.value === 0) ? (
            <div className="text-muted-foreground text-xs">
              No {options[current].toLowerCase()} activity recorded in this window.
            </div>
          ) : null}
          <div
            aria-hidden="true"
            className="text-muted-foreground flex justify-between text-xs tabular-nums"
          >
            <span>{bars[0]?.date}</span>
            <span>{bars.at(-1)?.date}</span>
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer font-medium">View daily values</summary>
            <table className="mt-2 w-full text-sm tabular-nums">
              <thead>
                <tr>
                  <th scope="col" className="text-left">
                    UTC date
                  </th>
                  <th scope="col" className="text-right">
                    {options[current]}
                  </th>
                </tr>
              </thead>
              <tbody>
                {bars.map(({ date, value }) => (
                  <tr key={date} className="border-border border-t">
                    <td className="py-1">{date}</td>
                    <td className="text-right">{value.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </div>
      ) : undefined}
    </ChartCard>
  );
}
