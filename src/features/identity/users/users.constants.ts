export const DEFAULT_USER_LOCALE = "en" as const;
export const DEFAULT_USER_TIMEZONE = "UTC" as const;
export const DEFAULT_USER_DATE_FORMAT = "YYYY-MM-DD" as const;

export const TIMEZONE_OPTIONS = [
  { label: "UTC (Coordinated Universal Time)", value: "UTC" },
  { label: "Asia/Kolkata (IST, +05:30)", value: "Asia/Kolkata" },
  { label: "Asia/Dubai (GST, +04:00)", value: "Asia/Dubai" },
  { label: "Asia/Singapore (SGT, +08:00)", value: "Asia/Singapore" },
  { label: "America/New_York (EST/EDT)", value: "America/New_York" },
  { label: "America/Los_Angeles (PST/PDT)", value: "America/Los_Angeles" },
  { label: "America/Chicago (CST/CDT)", value: "America/Chicago" },
  { label: "Europe/London (GMT/BST)", value: "Europe/London" },
  { label: "Europe/Paris (CET/CEST)", value: "Europe/Paris" },
  { label: "Europe/Berlin (CET/CEST)", value: "Europe/Berlin" },
  { label: "Australia/Sydney (AEST/AEDT)", value: "Australia/Sydney" },
];

export const LOCALE_OPTIONS = [
  { label: "English (US)", value: "en" },
  { label: "हिन्दी (Hindi)", value: "hi" },
];

export const DATE_FORMAT_OPTIONS = [
  { label: "YYYY-MM-DD (2026-11-20)", value: "YYYY-MM-DD" },
  { label: "DD/MM/YYYY (20/11/2026)", value: "DD/MM/YYYY" },
  { label: "MM/DD/YYYY (11/20/2026)", value: "MM/DD/YYYY" },
];
