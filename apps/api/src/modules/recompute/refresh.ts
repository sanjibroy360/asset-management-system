import type { Rule } from "@asset-status/shared";
import { evaluate } from "../../domain/rules/evaluate.js";
import { AssetModel } from "../../db/models/asset.js";
import { withTransaction } from "../../db/transaction.js";
import { loadRules } from "../rules/load-rules.js";

let refreshQueue: Promise<void> = Promise.resolve();

function reasonsEqual(
  left: ReadonlyArray<{ ruleId: string; severity: string; message: string }>,
  right: ReadonlyArray<{ ruleId: string; severity: string; message: string }>,
): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

async function refreshBatch(
  assetIds: string[],
  rules: readonly Rule[],
  now: Date,
): Promise<void> {
  await withTransaction(async (session) => {
    const currentRules = await loadRules();
    const assets = await AssetModel.find({
      _id: { $in: assetIds },
      deletedAt: null,
    })
      .session(session)
      .lean();

    for (const asset of assets) {
      const evaluation = evaluate(
        {
          fuelPct: asset.fuelPct,
          lastServiceDate: asset.lastServiceDate.toISOString().slice(0, 10),
          faultCodes: asset.faultCodes,
        },
        currentRules.length > 0 ? currentRules : rules,
        now,
      );

      if (
        asset.status === evaluation.status &&
        reasonsEqual(asset.statusReasons, evaluation.reasons)
      ) {
        continue;
      }

      await AssetModel.updateOne(
        { _id: asset._id, version: asset.version, deletedAt: null },
        {
          $set: {
            status: evaluation.status,
            statusReasons: evaluation.reasons,
          },
          $inc: { version: 1 },
        },
        { session, runValidators: true },
      );
    }
  });
}

async function runFullRefresh(now: Date, batchSize: number): Promise<void> {
  const rules = await loadRules();
  const assets = await AssetModel.find({ deletedAt: null })
    .select({ _id: 1 })
    .sort({ _id: 1 })
    .lean();

  for (let index = 0; index < assets.length; index += batchSize) {
    const batchIds = assets
      .slice(index, index + batchSize)
      .map((asset) => asset._id);
    await refreshBatch(batchIds, rules, now);
  }
}

export async function refreshAllAssets(
  now: Date,
  batchSize: number,
): Promise<void> {
  const run = refreshQueue.then(() => runFullRefresh(now, batchSize));
  refreshQueue = run.catch(() => undefined);
  await run;
}
