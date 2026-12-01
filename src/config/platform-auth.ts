import { z } from "zod";

export const completeStaffPasswordResetSchema = z
  .object({
    token: z.string().regex(/^[a-f0-9]{64}$/, "Open the reset link from your email"),
    password: z
      .string()
      .min(12)
      .max(100)
      .refine((password) => new TextEncoder().encode(password).length <= 72, {
        message: "Password must be at most 72 UTF-8 bytes",
      })
      .regex(/[a-z]/, "Include a lowercase letter")
      .regex(/[A-Z]/, "Include an uppercase letter")
      .regex(/[0-9]/, "Include a number")
      .regex(/[^a-zA-Z0-9]/, "Include a symbol"),
  })
  .strict();
export type CompleteStaffPasswordResetInput = z.infer<typeof completeStaffPasswordResetSchema>;
