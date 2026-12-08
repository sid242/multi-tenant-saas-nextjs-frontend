"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";

import { EmptyState } from "@/components/molecules/empty-state";
import { StatusBadge } from "@/components/molecules/status-badge";
import { DataTable } from "@/components/organisms/data-table";
import { Button } from "@/components/ui/button";
import { formatBytes, formatDateTime } from "@/lib/format";

import type { DataExportRequest } from "../types";
import { isExportDownloadAvailable } from "./export-history.utils";

const tones = {
  PENDING: "neutral",
  PROCESSING: "info",
  COMPLETED: "success",
  FAILED: "destructive",
} as const;

export function ExportHistory({
  items,
  loading,
}: {
  items: DataExportRequest[];
  loading: boolean;
}) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, 60000);
    return () => clearInterval(timer);
  }, []);
  return (
    <DataTable
      label="Data export history"
      rows={items}
      getRowId={(item) => item.id}
      loading={loading}
      emptyState={
        <EmptyState
          title="No data exports yet"
          description="Request an export to create a downloadable archive."
        />
      }
      columns={[
        { id: "created", heading: "Requested", cell: (item) => formatDateTime(item.createdAt) },
        {
          id: "status",
          heading: "Status",
          cell: (item) => <StatusBadge tone={tones[item.status]} label={item.status} />,
        },
        {
          id: "size",
          heading: "Size",
          className: "tabular-nums",
          cell: (item) =>
            item.fileSizeBytes != null ? formatBytes(item.fileSizeBytes) : "Processing",
        },
        {
          id: "download",
          heading: "Archive",
          cell: (item) => <ExportDownload item={item} now={now} />,
        },
      ]}
    />
  );
}

function ExportDownload({ item, now }: { item: DataExportRequest; now: number | null }) {
  if (item.status !== "COMPLETED" || !item.downloadUrl)
    return <span className="text-muted-foreground">Unavailable</span>;
  if (now === null) return <span className="text-muted-foreground">Checking expiry</span>;
  if (!isExportDownloadAvailable(item, now))
    return <StatusBadge tone="warning" label="Link expired" />;
  return (
    <Button variant="outline" size="sm" asChild>
      <a href={item.downloadUrl} target="_blank" rel="noopener noreferrer">
        <Download aria-hidden="true" /> Download archive
      </a>
    </Button>
  );
}
