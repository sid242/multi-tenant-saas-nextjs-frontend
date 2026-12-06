import { z } from "zod";

export const assignMemberSchema = z.object({
  memberId: z.string().uuid("Choose a member"),
});

export type AssignMemberValues = z.infer<typeof assignMemberSchema>;
