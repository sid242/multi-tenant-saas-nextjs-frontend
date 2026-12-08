import { StatusBadge } from "@/components/molecules/status-badge";
import type { FileScanStatus, FileStatus } from "@/lib/api/types";

const STATUS: Record<FileStatus, { label: string; variant: "success" | "warning" }> = {
  UPLOADED: { label: "Available", variant: "success" },
  PENDING: { label: "Pending", variant: "warning" },
};

/** Renders the file status badge component. */
export function FileStatusBadge({
  status,
  scanStatus,
}: {
  status: FileStatus;
  scanStatus?: FileScanStatus;
}) {
  if (scanStatus === "INFECTED") {
    return <StatusBadge tone="destructive" label="Quarantined" />;
  }
  if (scanStatus === "FAILED") return <StatusBadge tone="destructive" label="Scan failed" />;
  if (status === "UPLOADED" && scanStatus !== "CLEAN") {
    return (
      <StatusBadge tone="warning" label={scanStatus === "SKIPPED" ? "Unverified" : "Processing"} />
    );
  }
  const { label, variant } = STATUS[status] ?? { label: status, variant: "warning" };
  return <StatusBadge tone={variant} label={label} />;
}
