"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import {
  DownloadIcon,
  EyeIcon,
  FileIcon,
  Folder,
  FolderInput,
  LayoutGrid,
  List,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import { ColumnConfigDropdown } from "@/components/molecules/column-config-dropdown";
import { ConfirmDialog } from "@/components/molecules/confirm-dialog";
import { EmptyState } from "@/components/molecules/empty-state";
import { TablePagination } from "@/components/molecules/table-pagination";
import { DataTable } from "@/components/organisms/data-table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { hasTenantPermission, TENANT_PERMISSIONS, useTenantContext } from "@/features/tenants";
import { getErrorMessage } from "@/lib/api/errors";
import type { FileRecord } from "@/lib/api/types";
import { useCan } from "@/lib/auth/capabilities";
import { formatBytes, formatDate } from "@/lib/format";
import {
  useDebouncedCallback,
  useSearchQueryParams,
  useTableColumns,
  type TableColumnDef,
} from "@/lib/hooks";

import { getDownloadUrl } from "../api";
import { isFileAvailable } from "../availability";
import { triggerFileDownload } from "../download";
import { formatFolderTreeOptions, getFolderPath } from "../folder-utils";
import { useDeleteFile, useFiles, useFolders, useRetryFileScan, useUpdateFile } from "../queries";
import { useFileRealtime } from "../use-file-realtime";
import { FilePreviewDialog } from "./file-preview-dialog";
import { FileStatusBadge } from "./file-status-badge";

type FileColumnId = "name" | "size" | "status" | "added" | "actions";

const FILE_COLUMNS: TableColumnDef<FileColumnId>[] = [
  { id: "name", label: "Name", canHide: false, defaultVisible: true },
  { id: "size", label: "Size", canHide: true, defaultVisible: true },
  { id: "status", label: "Status", canHide: true, defaultVisible: true },
  { id: "added", label: "Date Added", canHide: true, defaultVisible: true },
  { id: "actions", label: "Actions", canHide: false, defaultVisible: true },
];

const COLUMN_CONFIG: Record<FileColumnId, { label: string; className?: string }> = {
  name: { label: "Name" },
  size: { label: "Size" },
  status: { label: "Status" },
  added: { label: "Added" },
  actions: { label: "Actions", className: "text-right" },
};

interface FileModalState {
  type: "preview" | "delete" | "move" | null;
  file: FileRecord | null;
}

interface FilesTableProps {
  folderId?: string | null;
  onNavigateFolder?: (folderId: string) => void;
}

/** Renders the files table component. */
export function FilesTable({ folderId, onNavigateFolder }: FilesTableProps = {}) {
  const [layout, setLayout] = useState<"list" | "grid">("list");
  const policyUpdate = useCan("files", "update");
  const policyDelete = useCan("files", "delete");
  useFileRealtime();
  const retryScan = useRetryFileScan();
  const { data: tenantContext } = useTenantContext();
  const canDelete =
    policyDelete &&
    hasTenantPermission(tenantContext?.permissions, TENANT_PERMISSIONS.FILES_DELETE);
  const canWrite =
    policyUpdate &&
    hasTenantPermission(tenantContext?.permissions, TENANT_PERMISSIONS.FILES_UPDATE);

  const { get, getNumber, setParam, setParams } = useSearchQueryParams();
  const [searchInput, setSearchInput] = useState<string>(() => get("q") ?? "");

  const queryParams = useMemo(() => {
    return {
      folderId: folderId ?? undefined,
      search: searchInput ? searchInput.trim() : undefined,
    };
  }, [folderId, searchInput]);

  const { data, isPending, isError, error, refetch } = useFiles(queryParams);
  const { data: folders = [] } = useFolders();
  const updateFileMutation = useUpdateFile();

  const treeOptions = useMemo(() => formatFolderTreeOptions(folders), [folders]);

  const fileList = useMemo(() => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if ("items" in data && Array.isArray(data.items)) return data.items;
    return [];
  }, [data]);
  const remove = useDeleteFile();

  const [modalState, setModalState] = useState<FileModalState>({ type: null, file: null });
  const [selectedFolderId, setSelectedFolderId] = useState<string>("root");

  const syncSearchParam = useDebouncedCallback((val: string) => {
    setParams({ q: val.trim() || null, page: null }, { mode: "replace", scroll: false });
  }, 250);

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e?.target?.value ?? "";
    setSearchInput(val);
    syncSearchParam.run(val);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    syncSearchParam.run("");
  };

  const rawPage = getNumber("page", 1) ?? 1;
  const page = Math.max(1, rawPage);
  const rawLimit = getNumber("limit", 10) ?? 10;
  const pageSize = [10, 20, 50].includes(rawLimit) ? rawLimit : 10;

  const handlePageSizeChange = (newSize: number) => {
    setParams(
      { limit: newSize === 10 ? null : newSize, page: null },
      { mode: "replace", scroll: false },
    );
  };

  const filteredFiles = useMemo(() => {
    const term = searchInput.trim().toLowerCase();
    if (!term) return fileList;
    return fileList.filter((f) => f?.filename?.toLowerCase().includes(term));
  }, [fileList, searchInput]);

  const totalPages = Math.max(1, Math.ceil(filteredFiles.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedFiles = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredFiles.slice(start, start + pageSize);
  }, [filteredFiles, safePage, pageSize]);

  const tableColumns = useTableColumns<FileColumnId>({
    columns: FILE_COLUMNS,
    tableId: "files_table",
  });

  async function download(file: FileRecord) {
    try {
      const { url } = await getDownloadUrl(file.id, "attachment");
      await triggerFileDownload(url, file.filename);
      toast.success(`Downloading ${file.filename}`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to download file."));
    }
  }

  function renderCell(colId: FileColumnId, file: FileRecord) {
    switch (colId) {
      case "name":
        return (
          <div key="name" className="max-w-64 truncate font-medium" title={file?.filename}>
            <div className="flex flex-col truncate">
              <button
                type="button"
                disabled={!isFileAvailable(file)}
                onClick={() => setModalState({ type: "preview", file })}
                className="hover:text-primary max-w-full truncate text-left font-medium transition-colors hover:underline"
              >
                {file?.filename}
              </button>
              {!folderId && file?.folderId ? (
                <button
                  type="button"
                  onClick={() => onNavigateFolder?.(file.folderId!)}
                  className="text-muted-foreground hover:text-primary mt-0.5 inline-flex max-w-full items-center gap-1 text-xs font-normal transition-colors"
                  title={`Folder: ${getFolderPath(file.folderId, folders)}`}
                >
                  <Folder className="size-3 shrink-0" />
                  <span className="truncate">{getFolderPath(file.folderId, folders)}</span>
                </button>
              ) : null}
            </div>
          </div>
        );
      case "size":
        return <div key="size">{formatBytes(file?.size ?? 0)}</div>;
      case "status":
        return (
          <div key="status">
            <FileStatusBadge status={file?.status} scanStatus={file?.scanStatus} />
          </div>
        );
      case "added":
        return (
          <div key="added" className="text-muted-foreground font-mono text-xs">
            {formatDate(file?.createdAt)}
          </div>
        );
      case "actions":
        return (
          <div key="actions" className="text-right">
            <Button
              size="icon"
              variant="ghost"
              aria-label={`Preview ${file?.filename}`}
              disabled={!isFileAvailable(file)}
              onClick={() => setModalState({ type: "preview", file })}
              title="Preview file directly"
              className="size-8 rounded-lg"
            >
              <EyeIcon className="size-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={`Download ${file?.filename}`}
              disabled={!isFileAvailable(file)}
              onClick={() => void download(file)}
              title="Download file"
              className="size-8 rounded-lg"
            >
              <DownloadIcon className="size-4" />
            </Button>
            {canWrite && file.canUpdate === true && file.scanStatus === "FAILED" && (
              <Button
                size="sm"
                variant="outline"
                disabled={retryScan.isPending}
                onClick={() =>
                  retryScan.mutate(file.id, {
                    onSuccess: () => toast.success("File queued for scanning"),
                    onError: (error) =>
                      toast.error(getErrorMessage(error, "Could not retry the scan.")),
                  })
                }
              >
                Retry scan
              </Button>
            )}
            {canWrite && file.canUpdate === true && (
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Move ${file?.filename} to folder`}
                onClick={() => {
                  setSelectedFolderId(file?.folderId ?? "root");
                  setModalState({ type: "move", file });
                }}
                title="Move to folder"
                className="size-8 rounded-lg"
              >
                <FolderInput className="size-4" />
              </Button>
            )}
            {canDelete && file.canDelete === true ? (
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Delete ${file?.filename}`}
                onClick={() => setModalState({ type: "delete", file })}
                title="Delete file"
                className="text-destructive hover:text-destructive size-8 rounded-lg"
              >
                <Trash2Icon className="size-4" />
              </Button>
            ) : null}
          </div>
        );
    }
  }

  if (isPending) {
    return (
      <div className="grid gap-2" aria-busy="true">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive" className="rounded-2xl">
        <AlertDescription className="flex items-center gap-3">
          {getErrorMessage(error, "Could not load your files.")}
          <Button size="sm" variant="outline" onClick={() => void refetch()} className="rounded-xl">
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (fileList.length === 0) {
    return (
      <EmptyState
        icon={<FileIcon />}
        title="No files yet"
        description="Upload your first file to see it here."
      />
    );
  }

  return (
    <div className="grid gap-3">
      {/* Table Toolbar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-xs flex-1">
          <SearchIcon className="text-muted-foreground absolute top-2.5 left-3 size-3.5" />
          <Input
            aria-label="Filter files by name"
            placeholder="Filter files by name…"
            value={searchInput}
            onChange={handleSearchChange}
            className="border-border/80 h-9 rounded-xl pr-7 pl-9 text-xs"
          />
          {searchInput ? (
            <button
              type="button"
              onClick={handleClearSearch}
              className="text-muted-foreground hover:text-foreground absolute top-2.5 right-2.5 p-0.5"
              aria-label="Clear search"
            >
              <XIcon className="size-3.5" />
            </button>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <p className="text-muted-foreground text-xs font-medium">
            {filteredFiles.length} {filteredFiles.length === 1 ? "file" : "files"}
            {searchInput ? ` (filtered from ${fileList.length})` : ""}
          </p>
          <div role="group" aria-label="File layout" className="flex gap-1">
            <Button
              type="button"
              size="icon-sm"
              variant={layout === "list" ? "secondary" : "outline"}
              aria-label="List view"
              aria-pressed={layout === "list"}
              onClick={() => setLayout("list")}
            >
              <List aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant={layout === "grid" ? "secondary" : "outline"}
              aria-label="Grid view"
              aria-pressed={layout === "grid"}
              onClick={() => setLayout("grid")}
            >
              <LayoutGrid aria-hidden="true" />
            </Button>
          </div>
          <ColumnConfigDropdown tableColumns={tableColumns} />
        </div>
      </div>

      {filteredFiles.length === 0 ? (
        <div className="border-border/80 rounded-2xl border p-8 text-center shadow-xs">
          <p className="text-sm font-medium">No files matching &ldquo;{searchInput}&rdquo;</p>
          <p className="text-muted-foreground pt-1 text-xs">
            Try adjusting your search terms or clear the filter.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="mt-3 rounded-xl text-xs"
            onClick={() => setSearchInput("")}
          >
            Clear Filter
          </Button>
        </div>
      ) : (
        <div className="border-border/80 overflow-hidden rounded-2xl border shadow-xs">
          <div className="w-full overflow-x-auto">
            {layout === "grid" ? (
              <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="File grid">
                {paginatedFiles.map((file) => (
                  <article
                    key={file.id}
                    className="bg-card border-border/80 space-y-3 rounded-2xl border p-4 shadow-xs"
                  >
                    <div className="bg-muted/40 flex h-24 items-center justify-center rounded-xl">
                      <FileIcon className="text-muted-foreground size-10" aria-hidden="true" />
                    </div>
                    {renderCell("name", file)}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-muted-foreground tabular-nums">
                        {formatBytes(file.size)}
                      </span>
                      <FileStatusBadge status={file.status} scanStatus={file.scanStatus} />
                    </div>
                    {renderCell("actions", file)}
                  </article>
                ))}
              </div>
            ) : (
              <DataTable<FileRecord>
                label="files table"
                rows={paginatedFiles ?? []}
                getRowId={(file) => String(file?.id)}
                loading={false}
                emptyState={null}
                columns={tableColumns.orderedVisibleColumns.map((colId) => {
                  const header = COLUMN_CONFIG[colId];
                  return {
                    id: colId,
                    heading: <>{header?.label}</>,
                    className: header?.className,
                    cell: (file) => renderCell(colId, file),
                  };
                })}
              />
            )}
          </div>
          <TablePagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredFiles.length}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 50]}
            onPageSizeChange={handlePageSizeChange}
            onPageChange={(p) =>
              setParam("page", p <= 1 ? null : p, { mode: "replace", scroll: false })
            }
            itemLabel="files"
          />
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={modalState.type === "delete"}
        onOpenChange={(open) => !open && setModalState({ type: null, file: null })}
        title="Delete file?"
        description={`"${modalState.file?.filename ?? ""}" will be permanently removed.`}
        confirmLabel="Delete"
        destructive
        pending={remove.isPending}
        onConfirm={() => {
          if (!modalState.file) return;
          const targetId = modalState.file.id;
          remove.mutate(targetId, {
            onSuccess: () => toast.success("File deleted"),
            onSettled: () => setModalState({ type: null, file: null }),
          });
        }}
      />

      {/* In-browser File Preview Modal */}
      <FilePreviewDialog
        file={modalState.file}
        open={modalState.type === "preview"}
        onOpenChange={(open) => !open && setModalState({ type: null, file: null })}
      />

      {/* Move to Folder Modal */}
      <Dialog
        open={modalState.type === "move"}
        onOpenChange={(open) => !open && setModalState({ type: null, file: null })}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Move File to Folder</DialogTitle>
            <DialogDescription>
              Select a destination folder for &quot;{modalState.file?.filename}&quot;.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-4">
            <label className="text-muted-foreground text-xs font-medium">Destination Folder</label>
            <Select value={selectedFolderId} onValueChange={setSelectedFolderId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select destination folder" />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                <SelectItem value="root">📂 Root (No Folder / Top Level)</SelectItem>
                {treeOptions.map((opt) => (
                  <SelectItem key={opt.id} value={opt.id}>
                    {"\u00A0\u00A0".repeat(opt.depth)}📁 {opt.name}
                    {opt.depth > 0 ? ` (${opt.path})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setModalState({ type: null, file: null })}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={updateFileMutation.isPending}
              onClick={async () => {
                if (!modalState.file) return;
                try {
                  await updateFileMutation.mutateAsync({
                    id: modalState.file.id,
                    folderId: selectedFolderId === "root" ? null : selectedFolderId,
                  });
                  toast.success("File moved successfully");
                  setModalState({ type: null, file: null });
                } catch {
                  toast.error("Failed to move file.");
                }
              }}
            >
              {updateFileMutation.isPending ? "Moving…" : "Move File"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
