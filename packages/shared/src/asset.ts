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

export const assetPatchSchema = z
  .strictObject({
    version: z.number().int().min(1),
    type: z.enum(["vehicle", "generator", "radio"]).optional(),
    location: z
      .strictObject({
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
      })
      .optional(),
    fuelPct: z.number().min(0).max(100).optional(),
    lastServiceDate: z.iso.date().optional(),
    faultCodes: z.array(z.string().trim().min(1)).optional(),
  })
  .refine(
    (patch) =>
      patch.type !== undefined ||
      patch.location !== undefined ||
      patch.fuelPct !== undefined ||
      patch.lastServiceDate !== undefined ||
      patch.faultCodes !== undefined,
    "An asset update must change at least one field",
  );

export type AssetPatch = z.infer<typeof assetPatchSchema>;
