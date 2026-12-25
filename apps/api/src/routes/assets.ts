import { Router } from "express";
import { z } from "zod";
import type { AppConfig } from "../config/env.js";
import { getAuthUser } from "../http/require-auth.js";
import { requireRole } from "../http/require-role.js";
import { createAsset } from "../modules/assets/create-asset.js";
import { getAsset } from "../modules/assets/get-asset.js";
import { listAssets } from "../modules/assets/list-assets.js";
import { updateAsset } from "../modules/assets/update-asset.js";
import { AppError } from "../http/errors.js";

function readAssetId(value: string | string[] | undefined): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Asset not found");
  }

  return value;
}

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export function createAssetsRouter(options: {
  clock: () => Date;
  config: AppConfig;
}) {
  const router = Router();
  const operatorOnly = requireRole("OPERATOR");

  router.get("/assets", async (request, response) => {
    const query = listQuerySchema.parse(request.query);
    const result = await listAssets(
      query,
      options.clock(),
      options.config.recomputeBatchSize,
    );
    response.status(200).json(result);
  });

  router.post("/assets", operatorOnly, async (request, response) => {
    const user = getAuthUser(response);
    const asset = await createAsset(
      request.body,
      options.clock(),
      { id: user.id, email: user.email },
      typeof response.locals.requestId === "string"
        ? response.locals.requestId
        : null,
    );
    response.status(201).json(asset);
  });

  router.get("/assets/:id", async (request, response) => {
    const asset = await getAsset(readAssetId(request.params.id), options.clock());
    response.status(200).json(asset);
  });

  router.patch("/assets/:id", operatorOnly, async (request, response) => {
    const user = getAuthUser(response);
    const asset = await updateAsset(
      readAssetId(request.params.id),
      request.body,
      options.clock(),
      { id: user.id, email: user.email },
      typeof response.locals.requestId === "string"
        ? response.locals.requestId
        : null,
    );
    response.status(200).json(asset);
  });

  return router;
}
