import { z } from "zod";

export const leadStatusSchema = z.enum([
  "new",
  "contacted",
  "qualified",
  "proposal",
  "won",
  "lost",
]);

export const leadSummarySchema = z.array(
  z.object({
    status: leadStatusSchema,
    currency: z.string().nullable(),
    count: z.number().int().nonnegative(),
    valueMinor: z.number().int(),
  }),
);

export const createLeadSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Valid email required"),
  phone: z.string().max(30).nullable().optional(),
  company: z.string().max(100).nullable().optional(),
  status: leadStatusSchema,
  value: z.number().int().min(0),
  departmentScopeId: z.string().uuid().nullable().optional().or(z.literal("")),
  shiftId: z.string().uuid().nullable().optional().or(z.literal("")),
  countryGeoId: z.number().int().positive().nullable().optional(),
  stateGeoId: z.number().int().positive().nullable().optional(),
  districtGeoId: z.number().int().positive().nullable().optional(),
  localityGeoId: z.number().int().positive().nullable().optional(),
  assignedMemberId: z.string().uuid().nullable().optional().or(z.literal("")),
  isConfidential: z.boolean(),
  notes: z.string().max(2000).nullable().optional(),
});

export type CreateLeadFormValues = z.infer<typeof createLeadSchema>;
