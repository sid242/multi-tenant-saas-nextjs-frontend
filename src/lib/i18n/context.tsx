"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { api } from "@/lib/api/http";
import { clientCookie, clientStorage } from "@/lib/storage";

import { dictionaries, en } from "./dictionaries";
import {
  DEFAULT_LOCALE,
  isSupportedLocale,
  SUPPORTED_LOCALES,
  type LocaleInfo,
  type SupportedLocale,
  type TranslationSchema,
} from "./types";

interface I18nContextValue {
  locale: SupportedLocale;
  setLocale: (locale: SupportedLocale, syncWithProfile?: boolean) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  locales: LocaleInfo[];
  currentLocaleInfo: LocaleInfo;
  isRTL: boolean;
  formatDate: (date: Date | string | number, options?: Intl.DateTimeFormatOptions) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatMoney: (amount: number, currency?: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const STORAGE_KEY = "app_locale";
const COOKIE_KEY = "app_locale";

function getInitialLocale(fallback: SupportedLocale = DEFAULT_LOCALE): SupportedLocale {
  if (typeof window === "undefined") return fallback;

  // 1. Cookie is single source of truth (aligns client and SSR)
  const cookieVal = clientCookie.get(COOKIE_KEY);
  if (cookieVal && isSupportedLocale(cookieVal)) return cookieVal;

  // 2. Centralized localStorage fallback
  const saved = clientStorage.getItem(STORAGE_KEY);
  if (saved && isSupportedLocale(saved)) return saved;

  // 3. Browser navigator language
  try {
    const navLang = navigator.language?.split("-")[0]?.toLowerCase();
    if (navLang && isSupportedLocale(navLang)) return navLang;
  } catch {
    // ignore
  }

  return fallback;
}

const localeListeners = new Set<() => void>();
let clientOverrideLocale: SupportedLocale | null = null;

function subscribeToLocale(listener: () => void) {
  localeListeners.add(listener);
  if (typeof window !== "undefined") {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        clientOverrideLocale = null;
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      localeListeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => {
    localeListeners.delete(listener);
  };
}

function notifyLocaleChange() {
  for (const listener of localeListeners) {
    listener();
  }
}

/**
 * Resolves nested key.
 */
export function resolveNestedKey(obj: unknown, path: string): string | undefined {
  if (!obj || typeof obj !== "object") return undefined;
  const parts = path.split(".");
  let current: unknown = obj;

  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }

  return typeof current === "string" ? current : undefined;
}

/** Renders the i18n provider component. */
export function I18nProvider({
  children,
  initialLocale,
}: {
  children: ReactNode;
  initialLocale?: SupportedLocale;
}) {
  const ssrFallback = initialLocale ?? DEFAULT_LOCALE;
  const locale = useSyncExternalStore(
    subscribeToLocale,
    () => clientOverrideLocale ?? getInitialLocale(ssrFallback),
    () => ssrFallback,
  );

  const currentLocaleInfo = useMemo(() => {
    return SUPPORTED_LOCALES.find((l) => l.code === locale) ?? SUPPORTED_LOCALES[0]!;
  }, [locale]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    document.documentElement.lang = locale;
    document.documentElement.dir = currentLocaleInfo.dir;
  }, [locale, currentLocaleInfo.dir]);

  const setLocale = useCallback((newLocale: SupportedLocale, syncWithProfile = false) => {
    clientOverrideLocale = newLocale;
    if (typeof window !== "undefined") {
      const isHttps = window.location.protocol === "https:";
      clientStorage.setItem(STORAGE_KEY, newLocale);
      clientCookie.set(COOKIE_KEY, newLocale, {
        maxAge: 31536000,
        sameSite: "Lax",
        secure: isHttps,
      });
      document.documentElement.lang = newLocale;
      const locInfo = SUPPORTED_LOCALES.find((l) => l.code === newLocale);
      if (locInfo) document.documentElement.dir = locInfo.dir;
    }
    notifyLocaleChange();
    const isPlatformRoute =
      typeof window !== "undefined" && window.location.pathname.startsWith("/platform");
    if (syncWithProfile && !isPlatformRoute && typeof window !== "undefined") {
      try {
        void api.patch("/users/me", { locale: newLocale }).catch(() => {
          // best-effort sync
        });
      } catch {
        // ignore
      }
    }
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      const activeDict: TranslationSchema = dictionaries[locale] ?? en;
      let text = resolveNestedKey(activeDict, key);

      // Fallback to English dictionary if key not found in active locale
      if (text === undefined && locale !== "en") {
        text = resolveNestedKey(en, key);
      }

      // If still not found, return key and warn in dev
      if (text === undefined) {
        if (process.env.NODE_ENV === "development") {
          console.warn('[i18n] Missing translation key: "%s" in locale: "%s"', key, locale);
        }
        return key;
      }

      // Interpolate parameters like {name}, {count}
      if (params) {
        text = text.replace(/{(\w+)}/g, (match, paramKey: string) => {
          const val = params[paramKey];
          return val !== undefined ? String(val) : match;
        });
      }

      return text;
    },
    [locale],
  );

  const formatDate = useCallback(
    (date: Date | string | number, options?: Intl.DateTimeFormatOptions): string => {
      try {
        const parsedDate = date instanceof Date ? date : new Date(date);
        return new Intl.DateTimeFormat(locale, options).format(parsedDate);
      } catch {
        return String(date);
      }
    },
    [locale],
  );

  const formatNumber = useCallback(
    (value: number, options?: Intl.NumberFormatOptions): string => {
      try {
        return new Intl.NumberFormat(locale, options).format(value);
      } catch {
        return String(value);
      }
    },
    [locale],
  );

  const formatMoney = useCallback(
    (amount: number, currency = "USD"): string => {
      try {
        return new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-US", {
          style: "currency",
          currency,
        }).format(amount);
      } catch {
        return `${currency} ${amount}`;
      }
    },
    [locale],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t,
      locales: SUPPORTED_LOCALES,
      currentLocaleInfo,
      isRTL: currentLocaleInfo.dir === "rtl",
      formatDate,
      formatNumber,
      formatMoney,
    }),
    [locale, setLocale, t, currentLocaleInfo, formatDate, formatNumber, formatMoney],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** React hook for translation. */
export function useTranslation(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useTranslation must be used within an I18nProvider");
  }
  return context;
}
