import { AssetModel } from "../../db/models/asset.js";
import { AppError } from "../../http/errors.js";
import { refreshAllAssets } from "../recompute/refresh.js";

export async function getAssetSummary(now: Date, batchSize: number) {
  try {
    await refreshAllAssets(now, batchSize);
  } catch {
    throw new AppError(
      503,
      "REFRESH_FAILED",
      "Asset statuses could not be refreshed",
    );
  }

  const rows = await AssetModel.aggregate<{ _id: string; count: number }>([
    { $match: { deletedAt: null } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const counts = {
    OK: 0,
    WARNING: 0,
    CRITICAL: 0,
  };

  for (const row of rows) {
    if (row._id === "OK" || row._id === "WARNING" || row._id === "CRITICAL") {
      counts[row._id] = row.count;
    }
  }

  return {
    total: counts.OK + counts.WARNING + counts.CRITICAL,
    counts,
  };
}
