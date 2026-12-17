interface RgbColor {
  r: number;
  g: number;
  b: number;
}

/**
 * Safely normalizes and parses a hex color string into RGB numbers.
 * Supports 3-digit (#RGB), 6-digit (#RRGGBB), or raw hex values.
 */
export function hexToRgb(rawHex?: string | null): RgbColor | null {
  if (!rawHex) return null;
  const clean = rawHex.trim().replace(/^#/, "");
  if (!/^(?:[\da-f]{3}|[\da-f]{6})$/i.test(clean)) return null;

  if (clean.length === 3) {
    const r = parseInt(`${clean[0]}${clean[0]}`, 16);
    const g = parseInt(`${clean[1]}${clean[1]}`, 16);
    const b = parseInt(`${clean[2]}${clean[2]}`, 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
    return { r, g, b };
  }

  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
    return { r, g, b };
  }

  return null;
}

/**
 * Calculates the relative luminance of a color under WCAG 2.1 specifications (0 = darkest, 1 = lightest).
 */
export function getLuminance(rawHex?: string | null): number {
  const rgb = hexToRgb(rawHex);
  if (!rgb) return 0.5;

  const normalize = (val: number) => {
    const channelNormalized = val / 255;
    return channelNormalized <= 0.04045
      ? channelNormalized / 12.92
      : Math.pow((channelNormalized + 0.055) / 1.055, 2.4);
  };

  const rLinear = normalize(rgb.r);
  const gLinear = normalize(rgb.g);
  const bLinear = normalize(rgb.b);

  return 0.2126 * rLinear + 0.7152 * gLinear + 0.0722 * bLinear;
}

/**
 * Calculates the WCAG contrast ratio between two hex colors (e.g. 4.5 for AA, 7.0 for AAA).
 */
export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getLuminance(hexA);
  const lumB = getLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export interface ComputedThemeTokens {
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  accent: string;
  accentForeground: string;
  ring: string;
  radius: string;
  fontFamily: TenantFontFamily;
  sidebarTheme: "DARK" | "LIGHT" | "BRAND";
  sidebarBg: string;
  sidebarFg: string;
  sidebarBorder: string;
  sidebarMuted: string;
  sidebarAccent: string;
  sidebarAccentFg: string;
  darkPrimary: string;
  darkPrimaryForeground: string;
  darkSecondary: string;
  darkSecondaryForeground: string;
  darkAccent: string;
  darkAccentForeground: string;
  darkRing: string;
  darkSidebarBg: string;
  darkSidebarFg: string;
  darkSidebarBorder: string;
  darkSidebarMuted: string;
  darkSidebarAccent: string;
  darkSidebarAccentFg: string;
}

export const TENANT_FONTS = {
  Inter: "--font-inter",
  "Plus Jakarta Sans": "--font-plus-jakarta-sans",
  Geist: "--font-geist",
  Poppins: "--font-poppins",
  Outfit: "--font-outfit",
  Roboto: "--font-roboto",
} as const;

type TenantFontFamily = keyof typeof TENANT_FONTS;

export interface BrandingPreset {
  id: string;
  name: string;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  primaryDarkColor: string;
  secondaryDarkColor: string;
  accentDarkColor: string;
  fontFamily: TenantFontFamily;
  sidebarTheme: "DARK" | "LIGHT" | "BRAND";
  borderRadius: string;
}

export const BRANDING_PRESETS: BrandingPreset[] = [
  {
    id: "modern-indigo",
    name: "Modern Indigo",
    description: "Deep indigo with vibrant cyan highlights and dark sleek sidebar",
    primaryColor: "#4F46E5",
    secondaryColor: "#E0E7FF",
    accentColor: "#06B6D4",
    primaryDarkColor: "#6366F1",
    secondaryDarkColor: "#312E81",
    accentDarkColor: "#22D3EE",
    fontFamily: "Inter",
    sidebarTheme: "DARK",
    borderRadius: "0.5rem",
  },
  {
    id: "fintech-emerald",
    name: "Fintech Emerald",
    description: "Clean enterprise green with sharp geometry and dark sidebar",
    primaryColor: "#059669",
    secondaryColor: "#D1FAE5",
    accentColor: "#10B981",
    primaryDarkColor: "#10B981",
    secondaryDarkColor: "#064E3B",
    accentDarkColor: "#34D399",
    fontFamily: "Plus Jakarta Sans",
    sidebarTheme: "DARK",
    borderRadius: "0.375rem",
  },
  {
    id: "corporate-navy",
    name: "Corporate Navy",
    description: "Executive navy anchor with full brand-tinted sidebar",
    primaryColor: "#1E3A8A",
    secondaryColor: "#DBEAFE",
    accentColor: "#3B82F6",
    primaryDarkColor: "#3B82F6",
    secondaryDarkColor: "#1E293B",
    accentDarkColor: "#60A5FA",
    fontFamily: "Roboto",
    sidebarTheme: "BRAND",
    borderRadius: "0.25rem",
  },
  {
    id: "vibrant-violet",
    name: "Vibrant Violet",
    description: "Playful purple & fuchsia with soft curved corners",
    primaryColor: "#7C3AED",
    secondaryColor: "#EDE9FE",
    accentColor: "#C026D3",
    primaryDarkColor: "#8B5CF6",
    secondaryDarkColor: "#4C1D95",
    accentDarkColor: "#D946EF",
    fontFamily: "Poppins",
    sidebarTheme: "DARK",
    borderRadius: "0.75rem",
  },
  {
    id: "warm-amber",
    name: "Warm Amber",
    description: "Friendly golden amber with clean light sidebar",
    primaryColor: "#D97706",
    secondaryColor: "#FEF3C7",
    accentColor: "#F59E0B",
    primaryDarkColor: "#F59E0B",
    secondaryDarkColor: "#78350F",
    accentDarkColor: "#FBBF24",
    fontFamily: "Outfit",
    sidebarTheme: "LIGHT",
    borderRadius: "0.5rem",
  },
  {
    id: "clean-slate",
    name: "Clean Slate",
    description: "Monochrome slate minimal aesthetic with geist typography",
    primaryColor: "#334155",
    secondaryColor: "#F1F5F9",
    accentColor: "#64748B",
    primaryDarkColor: "#94A3B8",
    secondaryDarkColor: "#1E293B",
    accentDarkColor: "#CBD5E1",
    fontFamily: "Geist",
    sidebarTheme: "DARK",
    borderRadius: "0.375rem",
  },
  {
    id: "ocean-blue",
    name: "Ocean Blue",
    description: "Trusted sky blue with fresh teal highlights",
    primaryColor: "#0177CC",
    secondaryColor: "#E9F3FE",
    accentColor: "#07A4A4",
    primaryDarkColor: "#188CEB",
    secondaryDarkColor: "#192F46",
    accentDarkColor: "#009A9A",
    fontFamily: "Inter",
    sidebarTheme: "DARK",
    borderRadius: "0.5rem",
  },
  {
    id: "teal-wave",
    name: "Teal Wave",
    description: "Calm teal with a warm coral spark, light sidebar",
    primaryColor: "#05837E",
    secondaryColor: "#E2F7F5",
    accentColor: "#E36654",
    primaryDarkColor: "#079A94",
    secondaryDarkColor: "#033633",
    accentDarkColor: "#D55948",
    fontFamily: "Plus Jakarta Sans",
    sidebarTheme: "LIGHT",
    borderRadius: "0.625rem",
  },
  {
    id: "forest-green",
    name: "Forest Green",
    description: "Natural deep green with lime freshness",
    primaryColor: "#258343",
    secondaryColor: "#E8F6EA",
    accentColor: "#849B11",
    primaryDarkColor: "#429C5A",
    secondaryDarkColor: "#1A3520",
    accentDarkColor: "#7C9205",
    fontFamily: "Roboto",
    sidebarTheme: "BRAND",
    borderRadius: "0.375rem",
  },
  {
    id: "ruby-red",
    name: "Ruby Red",
    description: "Bold ruby with golden amber accents",
    primaryColor: "#D73240",
    secondaryColor: "#FEEDEC",
    accentColor: "#C38406",
    primaryDarkColor: "#F45058",
    secondaryDarkColor: "#442322",
    accentDarkColor: "#B37903",
    fontFamily: "Inter",
    sidebarTheme: "DARK",
    borderRadius: "0.5rem",
  },
  {
    id: "rose-pink",
    name: "Rose Pink",
    description: "Soft modern rose with violet depth, rounded corners",
    primaryColor: "#CF386B",
    secondaryColor: "#FFEDF0",
    accentColor: "#A376E9",
    primaryDarkColor: "#EC5482",
    secondaryDarkColor: "#43232A",
    accentDarkColor: "#9769DC",
    fontFamily: "Poppins",
    sidebarTheme: "LIGHT",
    borderRadius: "0.75rem",
  },
  {
    id: "sunset-orange",
    name: "Sunset Orange",
    description: "Energetic orange with sunny yellow highlights",
    primaryColor: "#C05008",
    secondaryColor: "#FEEEE7",
    accentColor: "#AC9008",
    primaryDarkColor: "#DC692E",
    secondaryDarkColor: "#422518",
    accentDarkColor: "#9E8406",
    fontFamily: "Outfit",
    sidebarTheme: "LIGHT",
    borderRadius: "0.5rem",
  },
  {
    id: "royal-plum",
    name: "Royal Plum",
    description: "Rich plum purple with magenta accents",
    primaryColor: "#A94BBE",
    secondaryColor: "#F9EDFB",
    accentColor: "#E652A3",
    primaryDarkColor: "#C364D9",
    secondaryDarkColor: "#39253D",
    accentDarkColor: "#DB479A",
    fontFamily: "Poppins",
    sidebarTheme: "DARK",
    borderRadius: "0.75rem",
  },
  {
    id: "midnight-cyan",
    name: "Midnight Cyan",
    description: "Tech cyan on a sharp dark sidebar",
    primaryColor: "#067F94",
    secondaryColor: "#E2F6FB",
    accentColor: "#5E8CF9",
    primaryDarkColor: "#0A96AF",
    secondaryDarkColor: "#05343D",
    accentDarkColor: "#537FEB",
    fontFamily: "Geist",
    sidebarTheme: "DARK",
    borderRadius: "0.375rem",
  },
  {
    id: "graphite",
    name: "Graphite",
    description: "Quiet graphite with one cool blue accent",
    primaryColor: "#414856",
    secondaryColor: "#EFF2F7",
    accentColor: "#3E96EA",
    primaryDarkColor: "#828999",
    secondaryDarkColor: "#2A2E36",
    accentDarkColor: "#2F8ADC",
    fontFamily: "Geist",
    sidebarTheme: "DARK",
    borderRadius: "0.25rem",
  },
  {
    id: "olive-sand",
    name: "Olive and Sand",
    description: "Earthy olive with terracotta warmth",
    primaryColor: "#737734",
    secondaryColor: "#F2F4E3",
    accentColor: "#D47452",
    primaryDarkColor: "#8A8F4C",
    secondaryDarkColor: "#2E3010",
    accentDarkColor: "#C66846",
    fontFamily: "Plus Jakarta Sans",
    sidebarTheme: "LIGHT",
    borderRadius: "0.5rem",
  },
  {
    id: "coffee-gold",
    name: "Coffee Gold",
    description: "Warm coffee brown with golden highlights",
    primaryColor: "#976949",
    secondaryColor: "#FEEEE4",
    accentColor: "#B88A06",
    primaryDarkColor: "#B08060",
    secondaryDarkColor: "#412714",
    accentDarkColor: "#A97F05",
    fontFamily: "Roboto",
    sidebarTheme: "BRAND",
    borderRadius: "0.25rem",
  },
  {
    id: "berry-wine",
    name: "Berry Wine",
    description: "Deep wine red with fresh orange accents",
    primaryColor: "#C3457F",
    secondaryColor: "#FFECF2",
    accentColor: "#DF6C32",
    primaryDarkColor: "#DB5B94",
    secondaryDarkColor: "#41232F",
    accentDarkColor: "#D16022",
    fontFamily: "Outfit",
    sidebarTheme: "BRAND",
    borderRadius: "0.5rem",
  },
];

const DEFAULT_PRIMARY = "#4F46E5";
const DEFAULT_SECONDARY = "#f4f4f5";
const DEFAULT_SECONDARY_DARK = "#27272a";
const DEFAULT_ACCENT = "#06B6D4";
const DEFAULT_RADIUS = "0.5rem";
const DEFAULT_FONT = "Inter";
const DEFAULT_SIDEBAR_THEME: "DARK" | "LIGHT" | "BRAND" = "DARK";
const LIGHT_SURFACE = "#ffffff";
const DARK_SURFACE = "#18181b";
const DARK_INK = "#09090b";
// Pure black covers the narrow luminance range where the two preferred inks miss AA.
const BLACK = "#000000";

export const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
export const CSS_RADIUS_REGEX = /^(0|[0-9]+(?:\.[0-9]+)?(?:rem|px|em|%))$/;
export const CSS_SELECTOR_REGEX = /^[:a-zA-Z0-9_.-]+$/;

function sanitizeHexColor(color: unknown, fallback: string): string {
  if (typeof color === "string" && HEX_COLOR_REGEX.test(color.trim())) {
    return color.trim();
  }
  return fallback;
}

function sanitizeBorderRadius(radius: unknown, fallback: string): string {
  if (typeof radius === "string" && CSS_RADIUS_REGEX.test(radius.trim())) {
    return radius.trim();
  }
  return fallback;
}

function isTenantFont(font: string): font is TenantFontFamily {
  return Object.hasOwn(TENANT_FONTS, font);
}

function sanitizeFontFamily(font: unknown): TenantFontFamily {
  const name = typeof font === "string" ? font.trim() : "";
  return isTenantFont(name) ? name : DEFAULT_FONT;
}

export function tenantFontStack(font: unknown): string {
  return `var(${TENANT_FONTS[sanitizeFontFamily(font)]}), var(--font-devanagari), var(--font-tamil), ui-sans-serif, system-ui, sans-serif`;
}

function readableForeground(background: string): string {
  if (getContrastRatio(background, DARK_INK) >= 4.5) return DARK_INK;
  if (getContrastRatio(background, LIGHT_SURFACE) >= 4.5) return LIGHT_SURFACE;
  return BLACK;
}

function mixColor(base: RgbColor, target: RgbColor, fraction: number): string {
  const mix = (channel: number, end: number) =>
    Math.round(channel + (end - channel) * fraction)
      .toString(16)
      .padStart(2, "0");
  return `#${mix(base.r, target.r)}${mix(base.g, target.g)}${mix(base.b, target.b)}`;
}

function colorWithContrast(color: string, background: string, minimum: number): string {
  if (getContrastRatio(color, background) >= minimum) return color;
  const base = hexToRgb(color);
  const targetColor = readableForeground(background);
  const target = hexToRgb(targetColor);
  if (!base || !target) return targetColor;

  for (let step = 1; step < 20; step++) {
    const candidate = mixColor(base, target, step / 20);
    if (getContrastRatio(candidate, background) >= minimum) return candidate;
  }
  return targetColor;
}

function sidebarAccentColor(background: string, foreground: string): string {
  const base = hexToRgb(background);
  const target = hexToRgb(foreground);
  if (!base || !target) return background;
  const tint = mixColor(base, target, 0.08);
  return colorWithContrast(tint, foreground, 4.5);
}

function sanitizeSelector(selector: string, fallback = ":root"): string {
  if (typeof selector === "string" && CSS_SELECTOR_REGEX.test(selector.trim())) {
    return selector.trim();
  }
  return fallback;
}

export interface TenantThemeInput {
  primaryColor?: string | null;
  secondaryColor?: string | null;
  accentColor?: string | null;
  primaryDarkColor?: string | null;
  secondaryDarkColor?: string | null;
  accentDarkColor?: string | null;
  fontFamily?: string | null;
  sidebarTheme?: "DARK" | "LIGHT" | "BRAND" | string | null;
  borderRadius?: string | null;
  [key: string]: unknown;
}

/**
 * Computes runtime CSS variables with automated WCAG AA/AAA contrast matching for light & dark modes.
 */
export function computeTenantThemeTokens(branding?: TenantThemeInput | null): ComputedThemeTokens {
  const primary = sanitizeHexColor(branding?.primaryColor, DEFAULT_PRIMARY);
  const secondary = sanitizeHexColor(branding?.secondaryColor, DEFAULT_SECONDARY);
  const accent = sanitizeHexColor(branding?.accentColor, DEFAULT_ACCENT);
  const darkPrimary = sanitizeHexColor(
    branding?.primaryDarkColor,
    colorWithContrast(primary, DARK_SURFACE, 4.5),
  );
  const darkSecondary = sanitizeHexColor(
    branding?.secondaryDarkColor,
    branding?.secondaryColor && HEX_COLOR_REGEX.test(branding.secondaryColor.trim())
      ? secondary
      : DEFAULT_SECONDARY_DARK,
  );
  const darkAccent = sanitizeHexColor(
    branding?.accentDarkColor,
    colorWithContrast(accent, DARK_SURFACE, 4.5),
  );
  const radius = sanitizeBorderRadius(branding?.borderRadius, DEFAULT_RADIUS);
  const fontFamily = sanitizeFontFamily(branding?.fontFamily);
  const rawSidebarTheme =
    (branding?.sidebarTheme as "DARK" | "LIGHT" | "BRAND") || DEFAULT_SIDEBAR_THEME;
  const sidebarTheme = ["DARK", "LIGHT", "BRAND"].includes(rawSidebarTheme)
    ? rawSidebarTheme
    : "DARK";

  let sidebarBg = DARK_INK;
  if (sidebarTheme === "LIGHT") {
    sidebarBg = LIGHT_SURFACE;
  } else if (sidebarTheme === "BRAND") {
    sidebarBg = primary;
  }

  let darkSidebarBg = DARK_INK;
  if (sidebarTheme === "LIGHT") {
    darkSidebarBg = DARK_SURFACE;
  } else if (sidebarTheme === "BRAND") {
    darkSidebarBg = darkPrimary;
  }

  const sidebarFg = readableForeground(sidebarBg);
  const isSidebarDark = sidebarFg === LIGHT_SURFACE;
  const sidebarBorder = isSidebarDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.08)";
  const sidebarMuted = colorWithContrast(isSidebarDark ? "#a1a1aa" : "#71717a", sidebarBg, 4.5);
  const sidebarAccent = sidebarAccentColor(sidebarBg, sidebarFg);

  const darkSidebarFg = readableForeground(darkSidebarBg);
  const isDarkSidebarDark = darkSidebarFg === LIGHT_SURFACE;
  const darkSidebarBorder = isDarkSidebarDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.08)";
  const darkSidebarMuted = colorWithContrast(
    isDarkSidebarDark ? "#a1a1aa" : "#71717a",
    darkSidebarBg,
    4.5,
  );
  const darkSidebarAccent = sidebarAccentColor(darkSidebarBg, darkSidebarFg);

  return {
    primary,
    primaryForeground: readableForeground(primary),
    secondary,
    secondaryForeground: readableForeground(secondary),
    accent,
    accentForeground: readableForeground(accent),
    ring: colorWithContrast(primary, LIGHT_SURFACE, 3),
    radius,
    fontFamily,
    sidebarTheme,
    sidebarBg,
    sidebarFg,
    sidebarBorder,
    sidebarMuted,
    sidebarAccent,
    sidebarAccentFg: sidebarFg,
    darkPrimary,
    darkPrimaryForeground: readableForeground(darkPrimary),
    darkSecondary,
    darkSecondaryForeground: readableForeground(darkSecondary),
    darkAccent,
    darkAccentForeground: readableForeground(darkAccent),
    darkRing: colorWithContrast(darkPrimary, DARK_SURFACE, 3),
    darkSidebarBg,
    darkSidebarFg,
    darkSidebarBorder,
    darkSidebarMuted,
    darkSidebarAccent,
    darkSidebarAccentFg: darkSidebarFg,
  };
}

/**
 * Generates an inline CSS block containing the dynamic variables mapped to the target selector.
 */
export function generateTenantThemeCss(
  branding?: TenantThemeInput | null,
  selector = ":root",
): string {
  const safeSelector = sanitizeSelector(selector, ":root");
  const tokens = computeTenantThemeTokens(branding);

  return `
    ${safeSelector} {
      --primary: ${tokens.primary};
      --primary-foreground: ${tokens.primaryForeground};
      --secondary: ${tokens.secondary};
      --secondary-foreground: ${tokens.secondaryForeground};
      --accent: ${tokens.accent};
      --accent-foreground: ${tokens.accentForeground};
      --ring: ${tokens.ring};
      --chart-1: ${tokens.ring};
      --radius: ${tokens.radius};
      --font-tenant: ${tenantFontStack(tokens.fontFamily)};
      --sidebar: ${tokens.sidebarBg};
      --sidebar-foreground: ${tokens.sidebarFg};
      --sidebar-border: ${tokens.sidebarBorder};
      --sidebar-muted: ${tokens.sidebarMuted};
      --sidebar-accent: ${tokens.sidebarAccent};
      --sidebar-accent-foreground: ${tokens.sidebarAccentFg};
      font-family: var(--font-tenant);
    }

    .dark ${safeSelector},
    ${safeSelector}.dark {
      --primary: ${tokens.darkPrimary};
      --primary-foreground: ${tokens.darkPrimaryForeground};
      --secondary: ${tokens.darkSecondary};
      --secondary-foreground: ${tokens.darkSecondaryForeground};
      --accent: ${tokens.darkAccent};
      --accent-foreground: ${tokens.darkAccentForeground};
      --ring: ${tokens.darkRing};
      --chart-1: ${tokens.darkRing};
      --sidebar: ${tokens.darkSidebarBg};
      --sidebar-foreground: ${tokens.darkSidebarFg};
      --sidebar-border: ${tokens.darkSidebarBorder};
      --sidebar-muted: ${tokens.darkSidebarMuted};
      --sidebar-accent: ${tokens.darkSidebarAccent};
      --sidebar-accent-foreground: ${tokens.darkSidebarAccentFg};
    }
  `.trim();
}
