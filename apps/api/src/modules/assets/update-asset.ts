import { assetPatchSchema } from "@asset-status/shared";
import { evaluate } from "../../domain/rules/evaluate.js";
import { AssetModel } from "../../db/models/asset.js";
import { withTransaction } from "../../db/transaction.js";
import { AppError } from "../../http/errors.js";
import { writeAudit, type AuditActor } from "../audit/write-audit.js";
import { loadRules } from "../rules/load-rules.js";
import { serializeAsset } from "./serialize-asset.js";

function utcDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export async function updateAsset(
  assetId: string,
  input: unknown,
  now: Date,
  actor: AuditActor,
  requestId: string | null,
) {
  const patch = assetPatchSchema.parse(input);
  const today = now.toISOString().slice(0, 10);

  if (patch.lastServiceDate !== undefined && patch.lastServiceDate > today) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Last service date must not be in the future",
    );
  }

  return withTransaction(async (session) => {
    const current = await AssetModel.findOne({
      _id: assetId,
      deletedAt: null,
    })
      .session(session)
      .lean();

    if (!current) {
      throw new AppError(404, "NOT_FOUND", "Asset not found");
    }

    if (current.version !== patch.version) {
      throw new AppError(409, "STALE_VERSION", "Asset version is stale");
    }

    const next = {
      type: patch.type ?? current.type,
      location: patch.location ?? current.location,
      fuelPct: patch.fuelPct ?? current.fuelPct,
      lastServiceDate:
        patch.lastServiceDate ?? current.lastServiceDate.toISOString().slice(0, 10),
      faultCodes: patch.faultCodes ?? current.faultCodes,
    };

    const rules = await loadRules(session);
    const evaluation = evaluate(
      {
        fuelPct: next.fuelPct,
        lastServiceDate: next.lastServiceDate,
        faultCodes: next.faultCodes,
      },
      rules,
      now,
    );

    const updated = await AssetModel.findOneAndUpdate(
      { _id: assetId, version: patch.version, deletedAt: null },
      {
        $set: {
          type: next.type,
          location: next.location,
          fuelPct: next.fuelPct,
          lastServiceDate: utcDate(next.lastServiceDate),
          faultCodes: next.faultCodes,
          status: evaluation.status,
          statusReasons: evaluation.reasons,
        },
        $inc: { version: 1 },
      },
      { returnDocument: "after", runValidators: true, session },
    ).lean();

    if (!updated) {
      throw new AppError(409, "STALE_VERSION", "Asset version is stale");
    }

    const serialized = serializeAsset(updated);
    await writeAudit(
      {
        actor,
        action: "asset.updated",
        entityType: "asset",
        entityId: assetId,
        before: serializeAsset(current),
        after: serialized,
        requestId,
      },
      session,
    );

    return serialized;
  });
}
