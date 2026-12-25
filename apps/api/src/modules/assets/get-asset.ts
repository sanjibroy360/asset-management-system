import { evaluate } from "../../domain/rules/evaluate.js";
import { AssetModel } from "../../db/models/asset.js";
import { withTransaction } from "../../db/transaction.js";
import { AppError } from "../../http/errors.js";
import { writeAudit } from "../audit/write-audit.js";
import { loadRules } from "../rules/load-rules.js";
import {
  DETAIL_READ_ATTEMPT_LIMIT,
  decideLostVersionRace,
} from "./detail-read-retry.js";
import { serializeAsset } from "./serialize-asset.js";

function reasonsEqual(
  left: ReadonlyArray<{ ruleId: string; severity: string; message: string }>,
  right: ReadonlyArray<{ ruleId: string; severity: string; message: string }>,
): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

async function readActiveAsset(assetId: string) {
  const asset = await AssetModel.findOne({ _id: assetId, deletedAt: null }).lean();

  if (!asset) {
    throw new AppError(404, "NOT_FOUND", "Asset not found");
  }

  return asset;
}

export async function getAsset(assetId: string, now: Date) {
  try {
    for (let attempt = 1; attempt <= DETAIL_READ_ATTEMPT_LIMIT; attempt += 1) {
      const asset = await readActiveAsset(assetId);
      const rules = await loadRules();
      const evaluation = evaluate(
        {
          fuelPct: asset.fuelPct,
          lastServiceDate: asset.lastServiceDate.toISOString().slice(0, 10),
          faultCodes: asset.faultCodes,
        },
        rules,
        now,
      );

      if (
        asset.status === evaluation.status &&
        reasonsEqual(asset.statusReasons, evaluation.reasons)
      ) {
        return serializeAsset(asset);
      }

      const updated = await withTransaction(async (session) => {
        const saved = await AssetModel.findOneAndUpdate(
          { _id: asset._id, version: asset.version, deletedAt: null },
          {
            $set: {
              status: evaluation.status,
              statusReasons: evaluation.reasons,
            },
            $inc: { version: 1 },
          },
          { returnDocument: "after", runValidators: true, session },
        ).lean();

        if (!saved) {
          return null;
        }

        await writeAudit(
          {
            actor: { id: null, email: "system" },
            action: "asset.recomputed",
            entityType: "asset",
            entityId: asset._id,
            before: serializeAsset(asset),
            after: serializeAsset(saved),
            requestId: null,
          },
          session,
        );

        return saved;
      });

      if (updated) {
        return serializeAsset(updated);
      }

      if (decideLostVersionRace(attempt) === "give-up") {
        throw new AppError(
          503,
          "EVALUATION_FAILED",
          "Asset status could not be evaluated",
        );
      }
    }

    throw new AppError(
      503,
      "EVALUATION_FAILED",
      "Asset status could not be evaluated",
    );
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      503,
      "EVALUATION_FAILED",
      "Asset status could not be evaluated",
    );
  }
}
