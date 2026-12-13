import { z } from "zod";

const timeHHMM = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:MM format");

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(1, "Department name is required").max(120),
  code: z.string().trim().max(40).optional().nullable(),
  parentId: z.string().uuid().optional().nullable(),
});
export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;

export const updateDepartmentSchema = createDepartmentSchema.partial();
export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>;

export const createShiftSchema = z.object({
  name: z.string().trim().min(1, "Shift name is required").max(120),
  startTime: timeHHMM,
  endTime: timeHHMM,
  timezone: z.string().trim().min(1).max(64).default("UTC"),
});
export type CreateShiftInput = z.infer<typeof createShiftSchema>;

export const updateShiftSchema = createShiftSchema.partial();
export type UpdateShiftInput = z.infer<typeof updateShiftSchema>;

export const updateMemberScopesSchema = z.object({
  departmentIds: z.array(z.string().uuid()).optional(),
  shiftIds: z.array(z.string().uuid()).optional(),
  geoScopes: z
    .array(
      z.object({
        geoLevel: z.coerce.number().int().min(1).max(10),
        geoEntityId: z.coerce.number().int().positive(),
        includeChildren: z.boolean().default(true),
      }),
    )
    .optional(),
});
export type UpdateMemberScopesInput = z.infer<typeof updateMemberScopesSchema>;

export const memberScopesFormSchema = z.object({
  departments: z.record(z.string(), z.boolean().optional()),
  shifts: z.record(z.string(), z.boolean().optional()),
  geoScopes: z.array(
    z.object({
      geoLevel: z.number().int().min(1).max(10),
      geoEntityId: z.number().int().positive(),
      includeChildren: z.boolean(),
    }),
  ),
  countryId: z.string(),
  stateId: z.string(),
  districtId: z.string(),
});
export type MemberScopesFormValues = z.infer<typeof memberScopesFormSchema>;
