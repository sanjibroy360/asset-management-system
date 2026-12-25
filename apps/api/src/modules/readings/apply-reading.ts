import { readingSchema } from "@asset-status/shared";
import { evaluate } from "../../domain/rules/evaluate.js";
import { AssetModel } from "../../db/models/asset.js";
import { withTransaction } from "../../db/transaction.js";
import { AppError } from "../../http/errors.js";
import { writeAudit, type AuditActor } from "../audit/write-audit.js";
import { serializeAsset } from "../assets/serialize-asset.js";
import { loadRules } from "../rules/load-rules.js";

const fiveMinutesMs = 5 * 60 * 1000;

function utcDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function serializeReadingAsset(asset: {
  _id: string;
  type: string;
  location?: { lat: number; lng: number } | null;
  fuelPct: number;
  lastServiceDate: Date;
  faultCodes: string[];
  status: string;
  statusReasons: Array<{ ruleId: string; severity: string; message: string }>;
  version: number;
  observedAt?: Date | null;
  source: string;
}) {
  return {
    ...serializeAsset(asset),
    observedAt: asset.observedAt ? asset.observedAt.toISOString() : null,
    source: asset.source,
  };
}

export async function applyReading(
  input: unknown,
  now: Date,
  actor: AuditActor,
  requestId: string | null,
) {
  const reading = readingSchema.parse(input);
  const observedAt = new Date(reading.observedAt);

  if (observedAt.getTime() - now.getTime() > fiveMinutesMs) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "observedAt must not be more than 5 minutes ahead",
    );
  }

  const today = now.toISOString().slice(0, 10);
  if (reading.lastServiceDate !== undefined && reading.lastServiceDate > today) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Last service date must not be in the future",
    );
  }

  return withTransaction(async (session) => {
    const current = await AssetModel.findOne({
      _id: reading.assetId,
      deletedAt: null,
    })
      .session(session)
      .lean();

    if (!current) {
      throw new AppError(404, "NOT_FOUND", "Asset not found");
    }

    if (current.observedAt) {
      const stored = current.observedAt.getTime();
      const incoming = observedAt.getTime();

      if (incoming === stored) {
        return { applied: false as const, reason: "duplicate" as const };
      }

      if (incoming < stored) {
        return { applied: false as const, reason: "outdated" as const };
      }
    }

    const next = {
      type: reading.type ?? current.type,
      location: reading.location ?? current.location,
      fuelPct: reading.fuelPct ?? current.fuelPct,
      lastServiceDate:
        reading.lastServiceDate ??
        current.lastServiceDate.toISOString().slice(0, 10),
      faultCodes: reading.faultCodes ?? current.faultCodes,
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
      { _id: reading.assetId, version: current.version, deletedAt: null },
      {
        $set: {
          type: next.type,
          location: next.location,
          fuelPct: next.fuelPct,
          lastServiceDate: utcDate(next.lastServiceDate),
          faultCodes: next.faultCodes,
          status: evaluation.status,
          statusReasons: evaluation.reasons,
          observedAt,
          source: reading.source,
        },
        $inc: { version: 1 },
      },
      { returnDocument: "after", runValidators: true, session },
    ).lean();

    if (!updated) {
      throw new AppError(
        409,
        "STALE_VERSION",
        "Asset version is stale",
      );
    }

    await writeAudit(
      {
        actor,
        action: "asset.reading_applied",
        entityType: "asset",
        entityId: reading.assetId,
        before: serializeReadingAsset(current),
        after: serializeReadingAsset(updated),
        requestId,
      },
      session,
    );

    return { applied: true as const, asset: serializeAsset(updated) };
  });
}
