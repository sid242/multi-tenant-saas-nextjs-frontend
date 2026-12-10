import type { PresignedPost } from "@/lib/api/types";
import { resolveStorageUrl } from "@/lib/storage";

/**
 * Upload straight from the browser to S3 with either a presigned POST (fields non-empty)
 * or a presigned PUT (fields empty, e.g. Backblaze B2 / Cloudflare R2).
 * XMLHttpRequest is used because fetch() can't report upload progress.
 */
export function uploadToS3(
  post: PresignedPost,
  file: File,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const fieldEntries = Object.entries(post.fields);
    const isPresignedPut = fieldEntries.length === 0;
    const targetUrl = resolveStorageUrl(post.url);
    const xhr = new XMLHttpRequest();
    xhr.open(isPresignedPut ? "PUT" : "POST", targetUrl);
    if (isPresignedPut) {
      xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    }
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        const parser = typeof DOMParser !== "undefined" ? new DOMParser() : null;
        let s3Message = "";
        try {
          if (parser && xhr.responseText) {
            const xml = parser.parseFromString(xhr.responseText, "application/xml");
            s3Message = xml.querySelector("Message")?.textContent ?? "";
          }
        } catch {
          /* fallback */
        }
        reject(new Error(s3Message || `Upload failed (HTTP ${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });

    if (isPresignedPut) {
      xhr.send(file);
    } else {
      const form = new FormData();
      for (const [key, value] of fieldEntries) form.append(key, value);
      form.append("file", file); // S3 requires the file to be the LAST field
      xhr.send(form);
    }
  });
}

/**
 * Fetch-based S3 upload helper supporting both presigned POST and presigned PUT.
 */
export function uploadToS3Fetch(post: PresignedPost, file: File): Promise<Response> {
  const fieldEntries = Object.entries(post.fields);
  const targetUrl = resolveStorageUrl(post.url);
  if (fieldEntries.length === 0) {
    return fetch(targetUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });
  }
  const form = new FormData();
  for (const [key, value] of fieldEntries) form.append(key, value);
  form.append("file", file);
  return fetch(targetUrl, { method: "POST", body: form });
}
