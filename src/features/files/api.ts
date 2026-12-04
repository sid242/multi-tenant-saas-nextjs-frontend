import { api } from "@/lib/api/http";
import type {
  FileFolderRecord,
  FileRecord,
  FileShareRecord,
  FileVersionRecord,
  PresignedPost,
  StorageStats,
} from "@/lib/api/types";

export interface ListFilesParams {
  folderId?: string | null;
  search?: string;
  tag?: string;
  isDeleted?: boolean;
  limit?: number;
  offset?: number;
}

/**
 * Lists files.
 * @param params - Input parameter.
 * @param signal - Input parameter.
 */
export const listFiles = (params?: ListFilesParams, signal?: AbortSignal) => {
  const query = new URLSearchParams();
  if (params?.folderId) query.set("folderId", params.folderId);
  if (params?.search) query.set("search", params.search);
  if (params?.tag) query.set("tag", params.tag);
  if (params?.isDeleted !== undefined) query.set("isDeleted", String(params.isDeleted));
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.offset) query.set("offset", String(params.offset));

  const qs = query.toString();
  return api.get<{ items: FileRecord[]; total: number } | FileRecord[]>(
    `/files${qs ? `?${qs}` : ""}`,
    { signal },
  );
};

/**
 * Requests upload.
 * @param body - Input parameter.
 * @param signal - Input parameter.
 */
export const requestUpload = (
  body: {
    filename: string;
    contentType: string;
    folderId?: string | null;
    description?: string | null;
    tags?: string[];
  },
  signal?: AbortSignal,
) => api.post<{ fileId: string; upload: PresignedPost }>("/files/upload-url", body, { signal });

/**
 * Handles confirm upload.
 * @param id - Input parameter.
 * @param signal - Input parameter.
 */
export const confirmUpload = (id: string, signal?: AbortSignal) =>
  api.post<FileRecord>(`/files/${id}/confirm`, undefined, { signal });

/**
 * Retrieves download url.
 * @param id - Input parameter.
 * @param disposition - Input parameter.
 */
export const getDownloadUrl = (id: string, disposition?: "attachment" | "inline") =>
  api.get<{ url: string; expiresInSeconds: number }>(
    `/files/${id}/download-url${disposition ? `?disposition=${disposition}` : ""}`,
  );

/**
 * Updates file.
 * @param id - Input parameter.
 * @param body - Input parameter.
 */
export const updateFile = (
  id: string,
  body: {
    filename?: string;
    description?: string | null;
    tags?: string[];
    folderId?: string | null;
    visibility?: "PRIVATE" | "TENANT" | "PUBLIC_LINK";
  },
) => api.patch<FileRecord>(`/files/${id}`, body);

/**
 * Deletes file.
 * @param id - Input parameter.
 * @param permanent - Input parameter.
 */
export const deleteFile = (id: string, permanent = false) =>
  api.delete(`/files/${id}${permanent ? "?permanent=true" : ""}`);

/**
 * Handles restore file.
 * @param id - Input parameter.
 */
export const restoreFile = (id: string) => api.post<FileRecord>(`/files/${id}/restore`);

// ---------------------------------------------------------------------------
// Folders
// ---------------------------------------------------------------------------

/**
 * Lists folders.
 * @param parentId - Input parameter.
 * @param signal - Input parameter.
 */
export const listFolders = (parentId?: string, signal?: AbortSignal) =>
  api.get<FileFolderRecord[]>(`/files/folders${parentId ? `?parentId=${parentId}` : ""}`, {
    signal,
  });

/**
 * Creates folder.
 * @param body - Input parameter.
 */
export const createFolder = (body: {
  name: string;
  parentId?: string | null;
  color?: string | null;
}) => api.post<FileFolderRecord>("/files/folders", body);

/**
 * Updates folder.
 * @param id - Input parameter.
 * @param body - Input parameter.
 */
export const updateFolder = (
  id: string,
  body: { name?: string; color?: string | null; parentId?: string | null },
) => api.patch<FileFolderRecord>(`/files/folders/${id}`, body);

/**
 * Deletes folder.
 * @param id - Input parameter.
 */
export const deleteFolder = (id: string) => api.delete(`/files/folders/${id}`);

// ---------------------------------------------------------------------------
// Shares
// ---------------------------------------------------------------------------

/**
 * Creates share.
 * @param fileId - Input parameter.
 * @param body - Input parameter.
 */
export const createShare = (
  fileId: string,
  body: { password?: string; maxDownloads?: number; expiresInHours?: number },
) =>
  api.post<{
    shareId: string;
    token: string;
    expiresAt: string | null;
    maxDownloads: number | null;
  }>(`/files/${fileId}/shares`, body);

/**
 * Lists shares.
 * @param fileId - Input parameter.
 */
export const listShares = (fileId: string) => api.get<FileShareRecord[]>(`/files/${fileId}/shares`);

/**
 * Revokes share.
 * @param fileId - Input parameter.
 * @param shareId - Input parameter.
 */
export const revokeShare = (fileId: string, shareId: string) =>
  api.delete(`/files/${fileId}/shares/${shareId}`);

// ---------------------------------------------------------------------------
// Versions
// ---------------------------------------------------------------------------

/**
 * Lists versions.
 * @param fileId - Input parameter.
 */
export const listVersions = (fileId: string) =>
  api.get<FileVersionRecord[]>(`/files/${fileId}/versions`);

/**
 * Handles restore version.
 * @param fileId - Input parameter.
 * @param versionNumber - Input parameter.
 */
export const restoreVersion = (fileId: string, versionNumber: number) =>
  api.post<FileRecord>(`/files/${fileId}/versions/restore`, { versionNumber });

// ---------------------------------------------------------------------------
// Storage Stats
// ---------------------------------------------------------------------------

/** Retrieves storage stats. */
export const getStorageStats = () => api.get<StorageStats>("/files/stats");
