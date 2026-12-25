import { evaluate } from "../../domain/rules/evaluate.js";
import { AssetModel } from "../../db/models/asset.js";
import { withTransaction } from "../../db/transaction.js";
import { writeAudit } from "../audit/write-audit.js";
import { serializeAsset } from "../assets/serialize-asset.js";
import { loadRules } from "../rules/load-rules.js";

let refreshQueue: Promise<void> = Promise.resolve();

function reasonsEqual(
  left: ReadonlyArray<{ ruleId: string; severity: string; message: string }>,
  right: ReadonlyArray<{ ruleId: string; severity: string; message: string }>,
): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

async function refreshBatch(assetIds: string[], now: Date): Promise<void> {
  await withTransaction(async (session) => {
    const currentRules = await loadRules(session);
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
        currentRules,
        now,
      );

      if (
        asset.status === evaluation.status &&
        reasonsEqual(asset.statusReasons, evaluation.reasons)
      ) {
        continue;
      }

      const updated = await AssetModel.findOneAndUpdate(
        { _id: asset._id, version: asset.version, deletedAt: null },
        {
          $set: {
            status: evaluation.status,
            statusReasons: evaluation.reasons,
          },
          $inc: { version: 1 },
        },
        { session, runValidators: true, returnDocument: "after" },
      ).lean();

      if (!updated) {
        continue;
      }

      await writeAudit(
        {
          actor: { id: null, email: "system" },
          action: "asset.recomputed",
          entityType: "asset",
          entityId: asset._id,
          before: serializeAsset(asset),
          after: serializeAsset(updated),
          requestId: null,
        },
        session,
      );
    }
  });
}

async function runFullRefresh(now: Date, batchSize: number): Promise<void> {
  await loadRules();
  const assets = await AssetModel.find({ deletedAt: null })
    .select({ _id: 1 })
    .sort({ _id: 1 })
    .lean();

  for (let index = 0; index < assets.length; index += batchSize) {
    const batchIds = assets
      .slice(index, index + batchSize)
      .map((asset) => asset._id);
    await refreshBatch(batchIds, now);
  }
}

export async function refreshAllAssets(
  now: Date,
  batchSize: number,
): Promise<void> {
  // Always enqueue a new full refresh. An in-flight run may have loaded the
  // previous rules, so a later caller must not only wait for that run.
  const run = refreshQueue.then(() => runFullRefresh(now, batchSize));
  refreshQueue = run.catch(() => undefined);
  await run;
}
