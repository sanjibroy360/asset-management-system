import { Router } from "express";
import { z } from "zod";
import type { AppConfig } from "../config/env.js";
import { getAsset } from "../modules/assets/get-asset.js";
import { listAssets } from "../modules/assets/list-assets.js";

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export function createAssetsRouter(options: {
  clock: () => Date;
  config: AppConfig;
}) {
  const router = Router();

  router.get("/assets", async (request, response) => {
    const query = listQuerySchema.parse(request.query);
    const result = await listAssets(
      query,
      options.clock(),
      options.config.recomputeBatchSize,
    );
    response.status(200).json(result);
  });

  router.get("/assets/:id", async (request, response) => {
    const asset = await getAsset(request.params.id, options.clock());
    response.status(200).json(asset);
  });

  return router;
}
