/**
 * Centralized, safe client-side storage & cookie utilities with SSR guards and error handling.
 */

export const clientStorage = {
  /**
   * Retrieves item.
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

const SAFE_AVATAR_KEY_RE = /^avatars\/[a-zA-Z0-9._/-]+$/;
const SAFE_BRANDING_KEY_RE = /^tenants\/[a-zA-Z0-9-]+\/branding\/[a-zA-Z0-9._-]+$/;

function isSafePublicAssetKey(key: string): boolean {
  if (!key || key.includes("..") || key.includes("\\") || key.startsWith("/")) return false;
  return SAFE_AVATAR_KEY_RE.test(key) || SAFE_BRANDING_KEY_RE.test(key);
}

function extractPublicAssetKey(url: string): string | null {
  const trimmed = url.trim();
  if (isSafePublicAssetKey(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    const path = decodeURIComponent(parsed.pathname).replace(/^\/+/, "");
    const avatarsIdx = path.indexOf("avatars/");
    if (avatarsIdx !== -1) {
      const candidate = path.slice(avatarsIdx);
      if (isSafePublicAssetKey(candidate)) return candidate;
    }
    const tenantsIdx = path.indexOf("tenants/");
    if (tenantsIdx !== -1) {
      const candidate = path.slice(tenantsIdx);
      if (isSafePublicAssetKey(candidate)) return candidate;
    }
  } catch {
    /* not a URL */
  }
  return null;
}

/**
 * Resolves stored asset keys (`avatars/...`, `tenants/.../branding/...`) and legacy S3/MinIO
 * URLs to same-origin `/api/assets` or `/api/storage` proxy URLs so private buckets work
 * seamlessly across all environments without CORS or CSP issues.
 */
export function resolveStorageUrl(url?: string | null): string {
  if (!url) return "";
  if (url.startsWith("/api/storage/") || url.startsWith("/api/assets")) return url;
  if (url.startsWith("data:") || url.startsWith("blob:")) return url;

  const assetKey = extractPublicAssetKey(url);
  if (assetKey) {
    return `/api/assets?key=${encodeURIComponent(assetKey)}`;
  }

  if (process.env.NODE_ENV === "production") return url;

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
