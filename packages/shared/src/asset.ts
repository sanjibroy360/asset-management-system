import { z } from "zod";

export const evaluationAssetSchema = z.strictObject({
  fuelPct: z.number().min(0).max(100),
  lastServiceDate: z.iso.date(),
  faultCodes: z.array(z.string().trim().min(1)),
});

export type EvaluationAsset = z.infer<typeof evaluationAssetSchema>;

export const assetCreateSchema = z.strictObject({
  id: z.string().trim().min(1).max(40),
  type: z.enum(["vehicle", "generator", "radio"]),
  location: z.strictObject({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
  fuelPct: z.number().min(0).max(100),
  lastServiceDate: z.iso.date(),
  faultCodes: z.array(z.string().trim().min(1)).default([]),
});

export type AssetCreate = z.infer<typeof assetCreateSchema>;
