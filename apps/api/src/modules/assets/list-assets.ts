import { AssetModel } from "../../db/models/asset.js";
import { refreshAllAssets } from "../recompute/refresh.js";
import { AppError } from "../../http/errors.js";
import type { AssetListQuery } from "./asset-list-query.js";
import { serializeAsset } from "./serialize-asset.js";

export async function listAssets(
  query: AssetListQuery,
  now: Date,
  batchSize: number,
) {
  try {
    await refreshAllAssets(now, batchSize);
  } catch {
    throw new AppError(
      503,
      "REFRESH_FAILED",
      "Asset statuses could not be refreshed",
    );
  }

  const filter = query.status
    ? { deletedAt: null, status: query.status }
    : { deletedAt: null };

  const total = await AssetModel.countDocuments(filter);
  const documents = await AssetModel.find(filter)
    .sort({ _id: 1 })
    .skip((query.page - 1) * query.pageSize)
    .limit(query.pageSize)
    .lean();

  return {
    items: documents.map((asset) => serializeAsset(asset)),
    page: query.page,
    pageSize: query.pageSize,
    total,
  };
}
