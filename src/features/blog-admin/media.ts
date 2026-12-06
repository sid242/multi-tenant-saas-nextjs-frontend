import { z } from "zod";

import { api } from "@/lib/api/http";

export const mediaSchema = z.object({
  id: z.string(),
  filename: z.string(),
  alt: z.string(),
  width: z.number().nullable(),
  height: z.number().nullable(),
});
export async function getMedia(signal?: AbortSignal, page?: number, search = "") {
  const getPage = async (value: number) =>
    mediaSchema
      .array()
      .parse(
        await api.get<unknown>(
          `/platform/blog/media?${new URLSearchParams({ page: String(value), limit: "50", search })}`,
          { signal },
        ),
      );
  if (page) return getPage(page);
  const rows: z.infer<typeof mediaSchema>[] = [];
  for (let value = 1; value <= 200; value++) {
    const batch = await getPage(value);
    rows.push(...batch);
    if (batch.length < 50) break;
  }
  return rows;
}
export async function uploadMedia(file: File, alt: string) {
  const result = z
    .object({
      id: z.string(),
      upload: z.object({ url: z.string(), fields: z.record(z.string(), z.string()) }),
    })
    .parse(
      await api.post<unknown>("/platform/blog/media/upload", {
        filename: file.name,
        size: file.size,
        contentType: file.type,
        alt,
      }),
    );
  const form = new FormData();
  for (const [key, value] of Object.entries(result.upload.fields)) form.append(key, value);
  form.append("file", file);
  const response = await fetch(result.upload.url, { method: "POST", body: form });
  if (!response.ok) throw new Error("Image upload failed");
  await api.post(`/platform/blog/media/${result.id}/confirm`, {});
  return result.id;
}
