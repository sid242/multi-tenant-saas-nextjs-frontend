import { z } from "zod";

export const policyTemplateInputSchema = z.object({
  templateKey: z.enum(["OWN", "TEAM", "DEPARTMENT", "GEO"]),
  resource: z.string().min(1).max(50),
  action: z.string().trim().min(1).max(50),
  name: z.string().trim().min(2).max(100),
});

export const policyEffectSchema = z.enum(["allow", "deny"]);

export const createPolicySchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  description: z.string().max(500).optional(),
  resource: z.string().min(1, "Resource is required"),
  action: z.string().min(1, "Action is required"),
  effect: policyEffectSchema,
  conditionsJson: z.string().refine((val) => {
    try {
      JSON.parse(val);
      return true;
    } catch {
      return false;
    }
  }, "Conditions must be valid JSON"),
  priority: z.number().int(),
  isActive: z.boolean(),
});

export type CreatePolicyFormValues = z.infer<typeof createPolicySchema>;
