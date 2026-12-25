import { z } from "zod";

export const readingSchema = z
  .strictObject({
    assetId: z.string().trim().min(1).max(40),
    observedAt: z.iso.datetime(),
    source: z.string().trim().min(1).max(80),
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
    (reading) =>
      reading.type !== undefined ||
      reading.location !== undefined ||
      reading.fuelPct !== undefined ||
      reading.lastServiceDate !== undefined ||
      reading.faultCodes !== undefined,
    "A reading must include at least one changed value",
  );

export type ReadingInput = z.infer<typeof readingSchema>;
