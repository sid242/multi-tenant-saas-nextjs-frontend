import { z } from "zod";

import { tenantBrandingSchema } from "../../schemas";

const optionalColor = z
  .string()
  .trim()
  .regex(/^$|^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i, "Enter a valid hex color");
export const brandingFormSchema = z.object({
  companyName: z.string().trim().min(1).max(100),
  primaryColor: tenantBrandingSchema.shape.primaryColor.removeDefault(),
  secondaryColor: optionalColor,
  accentColor: tenantBrandingSchema.shape.accentColor.removeDefault(),
  primaryDarkColor: optionalColor,
  secondaryDarkColor: optionalColor,
  accentDarkColor: optionalColor,
  fontFamily: tenantBrandingSchema.shape.fontFamily.removeDefault(),
  sidebarTheme: tenantBrandingSchema.shape.sidebarTheme.removeDefault(),
  borderRadius: z
    .string()
    .regex(/^(?:0|(?:\d+(?:\.\d+)?)(?:px|rem|em|%))$/, "Enter a supported CSS radius"),
  logoUrl: z.string().nullable(),
  logoDarkUrl: z.string().nullable(),
  faviconUrl: z.string().nullable(),
  authCoverUrl: z.string().nullable(),
  authHeadline: z.string().max(150),
  authSubtitle: z.string().max(300),
  authLayout: z.enum(["SPLIT", "CARD"]),
  hideWatermark: z.boolean(),
  supportEmail: z.string().email().or(z.literal("")),
});
export type BrandingFormValues = z.infer<typeof brandingFormSchema>;
