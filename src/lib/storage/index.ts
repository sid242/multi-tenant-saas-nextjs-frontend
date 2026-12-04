/**
 * Centralized, safe client-side storage & cookie utilities with SSR guards and error handling.
 */

export const clientStorage = {
  /**
   * Retrieves item.
   * @param key - Input parameter.
   */
  getItem(key: string): string | null {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },

  /**
   * Sets item.
   * @param key - Input parameter.
   * @param value - Input parameter.
   */
  setItem(key: string, value: string): boolean {
    if (typeof window === "undefined") return false;
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Retrieves json.
   * @param key - Input parameter.
   * @param fallback - Input parameter.
   */
  getJSON<T>(key: string, fallback: T | null = null): T | null {
    const raw = this.getItem(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },

  /**
   * Sets json.
   * @param key - Input parameter.
   * @param value - Input parameter.
   */
  setJSON<T>(key: string, value: T): boolean {
    try {
      return this.setItem(key, JSON.stringify(value));
    } catch {
      return false;
    }
  },

  /**
   * Removes item.
   * @param key - Input parameter.
   */
  removeItem(key: string): boolean {
    if (typeof window === "undefined") return false;
    try {
      window.localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  },

  /** Clears the target value. */
  clear(): boolean {
    if (typeof window === "undefined") return false;
    try {
      window.localStorage.clear();
      return true;
    } catch {
      return false;
    }
  },
};

export const clientCookie = {
  /**
   * Retrieves the target value.
   * @param name - Input parameter.
   */
  get(name: string): string | null {
    if (typeof document === "undefined") return null;
    try {
      const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
      return match?.[1] ? decodeURIComponent(match[1]) : null;
    } catch {
      return null;
    }
  },

  /**
   * Sets the target value.
   * @param name - Input parameter.
   * @param value - Input parameter.
   * @param options - Input parameter.
   */
  set(
    name: string,
    value: string,
    options: {
      maxAge?: number;
      path?: string;
      sameSite?: "Lax" | "Strict" | "None";
      secure?: boolean;
    } = {},
  ): void {
    if (typeof document === "undefined") return;
    try {
      const {
        maxAge = 31536000, // 1 year
        path = "/",
        sameSite = "Lax",
        secure = false,
      } = options;
      const securePart = secure ? "; Secure" : "";
      document.cookie = `${name}=${encodeURIComponent(value)}; path=${path}; max-age=${maxAge}; SameSite=${sameSite}${securePart}`;
    } catch {
      /* ignore cookie errors */
    }
  },

  /**
   * Removes the target value.
   * @param name - Input parameter.
   * @param path - Input parameter.
   */
  remove(name: string, path = "/"): void {
    if (typeof document === "undefined") return;
    try {
      document.cookie = `${name}=; path=${path}; max-age=0; SameSite=Lax`;
    } catch {
      /* ignore cookie errors */
    }
  },
};

/**
 * In local development, storage presigned and public URLs point to MinIO (e.g. http://localhost:9000/app-uploads-local/...).
 * When testing on a mobile device or another machine on the LAN (e.g. browsing from http://192.168.1.x:3001),
 * subdomain multi-tenancy (e.g. acme-realty.localhost:3001), or dev tunnels, local storage requests are routed
 * through the same-origin `/api/storage` gateway to guarantee zero CORS, mixed-content, or port-forwarding issues.
 */
export function resolveStorageUrl(url?: string | null): string {
  if (!url) return "";
  if (process.env.NODE_ENV === "production") return url;
  if (url.startsWith("/api/storage/")) return url;
  if (url.startsWith("data:") || url.startsWith("blob:")) return url;

  if (url.startsWith("/app-uploads-local/")) {
    return `/api/storage${url}`;
  }

  try {
    const parsed = new URL(url);
    const isLocalPort = parsed.port === "9000" || parsed.port === "9001";
    const isLocalPath = parsed.pathname.startsWith("/app-uploads-local/");
    const hostname = parsed.hostname.toLowerCase();
    const isLocalHost =
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname.endsWith(".localhost") ||
      /^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(hostname);

    if (isLocalPort || (isLocalHost && isLocalPath)) {
      return `/api/storage/${encodeURIComponent(parsed.host)}${parsed.pathname}${parsed.search}`;
    }
  } catch {
    /* fallback to original url */
  }
  return url;
}
