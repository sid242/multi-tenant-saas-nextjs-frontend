"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  Loader2,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/organisms/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";

import type { ImportMemberRow, ValidateImportResult } from "../import-export.types";
import { useMemberImportJob, useQueueMemberImport, useValidateMemberImport } from "../queries";

interface BulkImportMembersDialogProps {
  tenantId?: string | null;
  onSuccess?: () => void;
}

const SAMPLE_CSV = `email,role,firstName,lastName,jobTitle,department,phone
alex.chen@example.com,ADMIN,Alex,Chen,Engineering Manager,Engineering,+1555123456
sarah.miller@example.com,MEMBER,Sarah,Miller,Senior Designer,Product Design,+1555234567
david.kumar@example.com,MEMBER,David,Kumar,Backend Engineer,Engineering,+1555345678`;

/** Renders the bulk import members dialog component. */
export function BulkImportMembersDialog({ tenantId, onSuccess }: BulkImportMembersDialogProps) {
  const [open, setOpen] = useState(false);
  const [csvContent, setCsvContent] = useState("");
  const [validationResult, setValidationResult] = useState<ValidateImportResult | null>(null);

  const validateMutation = useValidateMemberImport(tenantId);
  const queueMutation = useQueueMemberImport(tenantId);
  const [jobId, setJobId] = useState<string | null>(null);
  const { data: job, isError: jobUnavailable } = useMemberImportJob(tenantId, jobId);
  const isRunning = Boolean(
    jobId && !jobUnavailable && (!job || job.state === "active" || job.state === "waiting"),
  );

  const parseCsv = (text: string): ImportMemberRow[] => {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const firstLine = lines[0];
    if (!firstLine || lines.length < 2) return [];

    const headers = firstLine.split(",").map((h) => h.trim().toLowerCase().replace(/['"]/g, ""));
    const emailIdx = headers.indexOf("email");
    const roleIdx = headers.indexOf("role");
    const firstIdx = headers.indexOf("firstname");
    const lastIdx = headers.indexOf("lastname");
    const titleIdx = headers.indexOf("jobtitle");
    const deptIdx = headers.indexOf("department");
    const phoneIdx = headers.indexOf("phone");
    const managerIdx = headers.indexOf("manageremail");

    if (emailIdx === -1) return [];

    const rows: ImportMemberRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      const parts = line.split(",").map((p) => p.trim().replace(/^["']|["']$/g, ""));
      const email = parts[emailIdx];
      if (!email) continue;

      rows.push({
        email,
        role: roleIdx !== -1 && parts[roleIdx] ? parts[roleIdx] : "MEMBER",
        firstName: firstIdx !== -1 ? parts[firstIdx] : undefined,
        lastName: lastIdx !== -1 ? parts[lastIdx] : undefined,
        jobTitle: titleIdx !== -1 ? parts[titleIdx] : undefined,
        department: deptIdx !== -1 ? parts[deptIdx] : undefined,
        phone: phoneIdx !== -1 ? parts[phoneIdx] : undefined,
        managerEmail: managerIdx !== -1 ? parts[managerIdx] : undefined,
      });
    }

    return rows;
  };

  const handleValidate = async () => {
    const parsed = parseCsv(csvContent);
    if (parsed.length === 0) {
      toast.error("Invalid CSV format. Header row must include 'email'.");
      return;
    }

    try {
      const result = await validateMutation.mutateAsync(parsed);
      setValidationResult(result);
      if (result.exceedsQuota) {
        toast.warning(
          `Import exceeds remaining seat quota (${result.quotaAvailable} seat${
            result.quotaAvailable === 1 ? "" : "s"
          } available).`,
        );
      } else if (result.errorCount > 0) {
        toast.warning(`Validated with ${result.errorCount} duplicate or invalid row(s).`);
      } else {
        toast.success(`Validated ${result.validCount} valid member(s) ready for import.`);
      }
    } catch {
      toast.error("Failed to validate CSV rows. Please check format.");
    }
  };

  const handleImport = async () => {
    if (!validationResult) return;
    const validRows = validationResult.rows
      .filter((r) => r.status === "VALID")
      .map((r) => ({
        email: r.email,
        role: r.role,
        firstName: r.firstName,
        lastName: r.lastName,
        jobTitle: r.jobTitle,
        department: r.department,
        phone: r.phone,
        managerEmail: r.managerEmail,
      }));

    if (validRows.length === 0) {
      toast.error("No valid member rows to import.");
      return;
    }

    try {
      const queued = await queueMutation.mutateAsync(validRows);
      setJobId(queued.id);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Bulk import failed";
      toast.error(msg);
    }
  };

  const finishImport = () => {
    setJobId(null);
    if (job?.state === "completed") {
      setOpen(false);
      setCsvContent("");
      setValidationResult(null);
      onSuccess?.();
    }
  };

  const downloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const downloadLink = document.createElement("a");
    downloadLink.href = url;
    downloadLink.download = "workspace-members-sample.csv";
    downloadLink.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setCsvContent(content);
      setValidationResult(null);
    };
    reader.readAsText(file);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-1.5 shadow-2xs">
          <FileUp className="size-4" /> Bulk Import CSV
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[85vh] max-w-2xl flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Users className="text-primary size-4" /> Bulk Import Workspace Members
          </DialogTitle>
          <DialogDescription className="text-xs">
            Upload or paste a CSV roster to validate seat quotas and batch invite team members.
          </DialogDescription>
        </DialogHeader>

        <ol aria-label="Import progress" className="grid grid-cols-3 gap-2 border-b pb-4 text-xs">
          {["Upload CSV", "Preview & validate", "Import progress"].map((label, index) => {
            const current = jobId ? 2 : validationResult ? 1 : 0;
            return (
              <li
                key={label}
                aria-current={current === index ? "step" : undefined}
                className={
                  current === index ? "text-primary font-semibold" : "text-muted-foreground"
                }
              >
                <span className="mr-1 font-mono">{index + 1}.</span>
                {label}
              </li>
            );
          })}
        </ol>

        <div className="flex-1 space-y-4 overflow-y-auto py-2 pr-1">
          {jobId && (
            <div
              className="border-border space-y-2 rounded-xl border p-3 text-sm"
              aria-live="polite"
            >
              {isRunning && (
                <>
                  <p>{job?.state === "active" ? "Importing members" : "Import queued"}</p>
                  <Progress value={job?.progress ?? 0} aria-label="Member import progress" />
                </>
              )}
              {job?.state === "completed" && job.result && (
                <>
                  <p className="font-medium">
                    {job.result.importedCount} imported · {job.result.failedCount} failed
                  </p>
                  <ul className="text-muted-foreground space-y-1">
                    {job.result.results
                      .filter((row) => row?.status === "FAILED")
                      .map((row) => (
                        <li key={row?.email}>
                          {row?.email} · {row?.error ?? "Import failed"}
                        </li>
                      ))}
                  </ul>
                </>
              )}
              {job?.state === "failed" && (
                <p role="alert">
                  Import did not finish. Review the preview before submitting again.
                </p>
              )}
              {jobUnavailable && (
                <p role="alert">Import status is unavailable. Reopen the dialog to check again.</p>
              )}
            </div>
          )}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <label
                htmlFor="csv-file-input"
                className="hover:bg-muted/50 inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium shadow-2xs transition-colors"
              >
                <FileSpreadsheet className="text-success size-3.5" />
                Select CSV File
              </label>
              <input
                id="csv-file-input"
                type="file"
                accept=".csv,text/csv"
                disabled={Boolean(jobId) || queueMutation.isPending}
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={downloadSampleCsv}
              className="text-muted-foreground hover:text-foreground h-7 text-xs"
            >
              <Download className="mr-1 size-3" /> Download Sample CSV
            </Button>
          </div>

          <div className="space-y-1.5">
            <Textarea
              placeholder={SAMPLE_CSV}
              rows={5}
              disabled={Boolean(jobId) || queueMutation.isPending}
              value={csvContent}
              onChange={(e) => {
                setCsvContent(e.target.value);
                setValidationResult(null);
              }}
              className="font-mono text-xs"
            />
          </div>

          <div className="flex items-center justify-between">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={
                Boolean(jobId) ||
                queueMutation.isPending ||
                validateMutation.isPending ||
                !csvContent.trim()
              }
              onClick={handleValidate}
              className="text-xs"
            >
              {validateMutation.isPending ? (
                <Loader2 className="mr-1.5 size-3 animate-spin" />
              ) : null}
              Validate & Preview
            </Button>

            {validationResult && (
              <div className="flex items-center gap-2 text-xs">
                <Badge
                  variant={validationResult.exceedsQuota ? "destructive" : "secondary"}
                  className="font-mono text-xs"
                >
                  Seats Available: {validationResult.quotaAvailable}
                </Badge>
                <span className="text-muted-foreground">
                  {validationResult.validCount} valid / {validationResult.totalRows} total
                </span>
              </div>
            )}
          </div>

          {validationResult && (
            <div className="border-border/60 overflow-hidden rounded-md border">
              <DataTable
                label="bulk import members dialog"
                rows={validationResult.rows ?? []}
                getRowId={(row) => String(row.row)}
                loading={false}
                emptyState={null}
                columns={[
                  {
                    id: "column-0",
                    heading: <>#</>,
                    className: "text-muted-foreground font-mono text-xs",
                    cell: (row) => {
                      return <>{row.row}</>;
                    },
                  },
                  {
                    id: "column-1",
                    heading: <>Email</>,
                    className: "text-xs font-medium",
                    cell: (row) => {
                      return <>{row.email}</>;
                    },
                  },
                  {
                    id: "column-2",
                    heading: <>Role</>,
                    className: "text-xs",
                    cell: (row) => {
                      return (
                        <>
                          <Badge variant="outline" className="font-mono text-xs uppercase">
                            {row.role}
                          </Badge>
                        </>
                      );
                    },
                  },
                  {
                    id: "column-3",
                    heading: <>Department</>,
                    className: "text-muted-foreground text-xs",
                    cell: (row) => {
                      return <>{row.department || "—"}</>;
                    },
                  },
                  {
                    id: "column-4",
                    heading: <>Validation</>,
                    className: "text-right",
                    cell: (row) => {
                      return (
                        <>
                          {row.status === "VALID" ? (
                            <Badge
                              variant="secondary"
                              className="bg-success/10 text-success dark:text-success text-xs"
                            >
                              <CheckCircle2 className="mr-1 size-3" /> Valid
                            </Badge>
                          ) : (
                            <Badge variant="destructive" className="text-xs">
                              <AlertCircle className="mr-1 size-3" /> {row.error || "Duplicate"}
                            </Badge>
                          )}
                        </>
                      );
                    },
                  },
                ]}
              />
            </div>
          )}
        </div>

        <DialogFooter className="border-t pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpen(false)}
            className="text-xs"
          >
            {jobId ? "Close" : "Cancel"}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={
              jobId
                ? isRunning
                : queueMutation.isPending ||
                  !validationResult ||
                  validationResult.validCount === 0 ||
                  validationResult.exceedsQuota
            }
            onClick={jobId ? finishImport : handleImport}
            className="text-xs"
          >
            {(queueMutation.isPending || isRunning) && (
              <Loader2 className="mr-1.5 size-3 animate-spin" />
            )}
            {jobId ? (isRunning ? "Import running" : "Done") : "Import Valid Members"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
