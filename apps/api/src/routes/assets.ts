import { Router } from "express";
import type { AppConfig } from "../config/env.js";
import {
  permittedAssetCreateParams,
  permittedAssetListQuery,
  permittedAssetPatchParams,
} from "../http/permitted-params.js";
import { getAuthUser } from "../http/require-auth.js";
import { requireRole } from "../http/require-role.js";
import { assetListQuerySchema } from "../modules/assets/asset-list-query.js";
import { createAsset } from "../modules/assets/create-asset.js";
import { getAsset } from "../modules/assets/get-asset.js";
import { getAssetSummary } from "../modules/assets/get-asset-summary.js";
import { listAssets } from "../modules/assets/list-assets.js";
import { updateAsset } from "../modules/assets/update-asset.js";
import { AppError } from "../http/errors.js";

function readAssetId(value: string | string[] | undefined): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Asset not found");
  }

  return value;
}

export function createAssetsRouter(options: {
  clock: () => Date;
  config: AppConfig;
}) {
  const router = Router();
  const operatorOnly = requireRole("OPERATOR");

  router.get("/assets", async (request, response) => {
    const query = assetListQuerySchema.parse(
      permittedAssetListQuery(request.query),
    );
    const result = await listAssets(
      query,
      options.clock(),
      options.config.recomputeBatchSize,
    );
    response.status(200).json(result);
  });

  router.get("/assets/summary", async (_request, response) => {
    const summary = await getAssetSummary(
      options.clock(),
      options.config.recomputeBatchSize,
    );
    response.status(200).json(summary);
  });

  router.post("/assets", operatorOnly, async (request, response) => {
    const user = getAuthUser(response);
    const asset = await createAsset(
      permittedAssetCreateParams(request.body),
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
      permittedAssetPatchParams(request.body),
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
