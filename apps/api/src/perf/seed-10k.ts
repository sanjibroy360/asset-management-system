import { evaluate } from "../domain/rules/evaluate.js";
import { AssetModel } from "../db/models/asset.js";
import { loadRules } from "../modules/rules/load-rules.js";
import { seedDatabase } from "../db/seed.js";

function utcDateOffset(now: Date, daysAgo: number): Date {
  const utc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() - daysAgo,
  );
  return new Date(utc);
}

export async function seedTenThousandAssets(now: Date = new Date()): Promise<number> {
  await seedDatabase(now);
  await AssetModel.deleteMany({ _id: /^AST-/ });
  const rules = await loadRules();
  const types = ["vehicle", "generator", "radio"] as const;

  for (let index = 1; index <= 10000; index += 1) {
    const id = `PERF-${String(index).padStart(5, "0")}`;
    const type = types[(index - 1) % types.length] ?? "vehicle";
    const fuelPct =
      index % 11 === 0 ? 8 : index % 5 === 0 ? 18 : 40 + (index % 40);
    const daysAgo = index % 7 === 0 ? 95 : 30 + (index % 40);
    const lastServiceDate = utcDateOffset(now, daysAgo);
    const faultCodes = index % 9 === 0 ? ["P0300"] : [];
    const evaluation = evaluate(
      {
        fuelPct,
        lastServiceDate: lastServiceDate.toISOString().slice(0, 10),
        faultCodes,
      },
      rules,
      now,
    );

    await AssetModel.updateOne(
      { _id: id },
      {
        $setOnInsert: {
          _id: id,
          type,
          location: {
            lat: 12.9 + (index % 80) / 100,
            lng: 77.5 + (index % 80) / 100,
          },
          fuelPct,
          lastServiceDate,
          faultCodes,
          status: evaluation.status,
          statusReasons: evaluation.reasons,
          observedAt: now,
          source: "seed",
          version: 1,
          deletedAt: null,
        },
      },
      { upsert: true, runValidators: true },
    );
  }

  return AssetModel.countDocuments({ deletedAt: null });
}
