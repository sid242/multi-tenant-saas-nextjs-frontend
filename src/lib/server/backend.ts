import "server-only";

import { getEnv } from "./env";

export interface BackendInit extends Omit<RequestInit, "headers"> {
  token?: string | null;
  json?: unknown;
  headers?: Record<string, string | undefined>;
  search?: string;
  next?: NextFetchRequestConfig;
}

/**
 * Handles backend url.
 */
export function backendUrl(path: string, search = ""): string {
  const base = getEnv().API_URL.replace(/\/+$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}${search}`;
}

/** Server-to-server call to the backend API. */
export async function backendFetch(path: string, init: BackendInit = {}): Promise<Response> {
  const { token, json, headers = {}, search, next, cache, ...rest } = init;
  const requestHeaders = new Headers();
  requestHeaders.set("accept", "application/json");
  if (json !== undefined) requestHeaders.set("content-type", "application/json");
  const bffSecret = getEnv().BFF_SHARED_SECRET;
  if (bffSecret) requestHeaders.set("x-bff-secret", bffSecret);
  for (const [key, value] of Object.entries(headers)) {
    if (value) requestHeaders.set(key, value);
  }
  if (token) requestHeaders.set("authorization", `Bearer ${token}`);

  const useNextCache = next?.revalidate !== undefined || Boolean(next?.tags?.length);

  return fetch(backendUrl(path, search), {
    ...rest,
    headers: requestHeaders,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    ...(next ? { next } : {}),
    ...(cache !== undefined ? { cache } : useNextCache ? {} : { cache: "no-store" }),
    signal: rest.signal ?? AbortSignal.timeout(15_000),
  });
}
