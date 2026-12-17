import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import {
  Geist,
  Inter,
  Noto_Sans_Devanagari,
  Noto_Sans_Tamil,
  Outfit,
  Plus_Jakarta_Sans,
  Poppins,
  Roboto,
} from "next/font/google";
import { cookies, headers } from "next/headers";

import { AppProviders } from "@/components/providers/app-providers";
import { siteConfig } from "@/config/site";
import { DEFAULT_LOCALE, isSupportedLocale, type SupportedLocale } from "@/lib/i18n";

import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  variable: "--font-poppins",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", preload: false });
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
  preload: false,
});
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", preload: false });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", preload: false });
const roboto = Roboto({ subsets: ["latin"], variable: "--font-roboto", preload: false });
const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  preload: false,
});
const notoTamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-tamil",
  preload: false,
});

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

/** Renders the root layout component. */
export default async function RootLayout({ children }: { children: ReactNode }) {
  // Reading headers() opts the app into dynamic rendering, which the per-request CSP nonce requires.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get("app_locale")?.value;
  const initialLocale: SupportedLocale = isSupportedLocale(cookieLocale)
    ? cookieLocale
    : DEFAULT_LOCALE;

  return (
    <html
      lang={initialLocale}
      className={[
        poppins.variable,
        inter.variable,
        jakarta.variable,
        geist.variable,
        outfit.variable,
        roboto.variable,
        notoDevanagari.variable,
        notoTamil.variable,
      ].join(" ")}
      suppressHydrationWarning
    >
      <body className="font-sans">
        <a
          href="#main"
          className="focus:bg-background sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:px-3 focus:py-2 focus:text-sm focus:shadow"
        >
          Skip to content
        </a>
        <AppProviders nonce={nonce} initialLocale={initialLocale}>
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
