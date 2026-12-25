import { assetCreateSchema } from "@asset-status/shared";
import { evaluate } from "../../domain/rules/evaluate.js";
import { AssetModel } from "../../db/models/asset.js";
import { withTransaction } from "../../db/transaction.js";
import { AppError } from "../../http/errors.js";
import { writeAudit, type AuditActor } from "../audit/write-audit.js";
import { loadRules } from "../rules/load-rules.js";
import { serializeAsset } from "./serialize-asset.js";

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function utcDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export async function createAsset(
  input: unknown,
  now: Date,
  actor: AuditActor,
  requestId: string | null,
) {
  const payload = assetCreateSchema.parse(input);
  const today = now.toISOString().slice(0, 10);

  if (payload.lastServiceDate > today) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Last service date must not be in the future",
    );
  }

  return withTransaction(async (session) => {
    const existing = await AssetModel.findById(payload.id).session(session).lean();

    if (existing) {
      throw new AppError(409, "DUPLICATE_ID", "Asset id already exists");
    }

    const rules = await loadRules(session);
    const evaluation = evaluate(
      {
        fuelPct: payload.fuelPct,
        lastServiceDate: payload.lastServiceDate,
        faultCodes: payload.faultCodes,
      },
      rules,
      now,
    );

    try {
      await AssetModel.create(
        [
          {
            _id: payload.id,
            type: payload.type,
            location: payload.location,
            fuelPct: payload.fuelPct,
            lastServiceDate: utcDate(payload.lastServiceDate),
            faultCodes: payload.faultCodes,
            status: evaluation.status,
            statusReasons: evaluation.reasons,
            observedAt: null,
            source: "manual",
            version: 1,
            deletedAt: null,
          },
        ],
        { session },
      );
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new AppError(409, "DUPLICATE_ID", "Asset id already exists");
      }

      throw error;
    }

    const created = await AssetModel.findById(payload.id).session(session).lean();

    if (!created) {
      throw new AppError(503, "EVALUATION_FAILED", "Asset could not be created");
    }

    const serialized = serializeAsset(created);
    await writeAudit(
      {
        actor,
        action: "asset.created",
        entityType: "asset",
        entityId: payload.id,
        before: null,
        after: serialized,
        requestId,
      },
      session,
    );

    return serialized;
  });
}
