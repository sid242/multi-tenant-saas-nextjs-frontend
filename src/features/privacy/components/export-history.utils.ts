import type { DataExportRequest } from "../types";

export function isExportDownloadAvailable(item: DataExportRequest, now: number): boolean {
  if (item.status !== "COMPLETED" || !item.downloadUrl) return false;
  return !item.expiresAt || Date.parse(item.expiresAt) > now;
}
