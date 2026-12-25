import { z } from "zod";

export const loginSchema = z.strictObject({
  email: z.email().transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(200),
});

export type LoginInput = z.infer<typeof loginSchema>;
