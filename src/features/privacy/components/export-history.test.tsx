import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";

import type { DataExportRequest } from "../types";
import { ExportHistory } from "./export-history";
import { isExportDownloadAvailable } from "./export-history.utils";

afterEach(() => vi.useRealTimers());

it("only offers downloads for completed, unexpired exports and preserves zero-byte sizes", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
  const base: DataExportRequest = {
    id: "export-1",
    scope: "USER",
    status: "COMPLETED",
    fileSizeBytes: 0,
    createdAt: "2026-12-07T10:00:00Z",
    expiresAt: "2026-12-08T10:00:00Z",
    downloadUrl: "https://storage.example.test/archive.zip",
  };
  const render = (item: DataExportRequest) =>
    renderToStaticMarkup(<ExportHistory items={[item]} loading={false} />);
  const now = Date.now();
  expect(isExportDownloadAvailable(base, now)).toBe(true);
  expect(render(base)).toContain("0 B");
  expect(isExportDownloadAvailable({ ...base, status: "FAILED" }, now)).toBe(false);
  expect(isExportDownloadAvailable({ ...base, expiresAt: "2026-12-07T11:00:00Z" }, now)).toBe(
    false,
  );
  expect(isExportDownloadAvailable({ ...base, expiresAt: "invalid" }, now)).toBe(false);
  expect(render({ ...base, expiresAt: "2026-12-07T11:00:00Z" })).not.toContain("href=");
});
