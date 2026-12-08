import { z } from "zod";

export const accountDeletionFormSchema = z.object({
  password: z.string(),
  reason: z.string().trim().max(500),
});
export function workspaceClosureFormSchema(slug: string) {
  return z
    .object({
      slugConfirmation: z.string().trim().toLowerCase(),
      reason: z.string().trim().max(500),
    })
    .refine((value) => value.slugConfirmation === slug.toLowerCase(), {
      path: ["slugConfirmation"],
      message: "Enter the workspace slug to confirm closure.",
    });
}
