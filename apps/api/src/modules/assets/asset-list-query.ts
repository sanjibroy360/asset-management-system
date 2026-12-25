import { z } from "zod";

export const assetStatusSchema = z.enum(["OK", "WARNING", "CRITICAL"]);

export const assetListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: assetStatusSchema.optional(),
});

export type AssetListQuery = z.infer<typeof assetListQuerySchema>;
