import { z } from "zod";

export const evaluationAssetSchema = z.strictObject({
  fuelPct: z.number().min(0).max(100),
  lastServiceDate: z.iso.date(),
  faultCodes: z.array(z.string().trim().min(1)),
});

export type EvaluationAsset = z.infer<typeof evaluationAssetSchema>;
