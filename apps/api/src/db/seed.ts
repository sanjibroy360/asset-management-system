import { evaluate } from "../domain/rules/evaluate.js";
import type { Rule } from "@asset-status/shared";
import { loadRules } from "../modules/rules/load-rules.js";
import { AssetModel } from "./models/asset.js";
import { RuleModel } from "./models/rule.js";
import { UserModel } from "./models/user.js";
import { hashPassword } from "../modules/auth/password.js";
import { loadEnv } from "../config/env.js";

const defaultRules = [
  {
    _id: "low-fuel",
    name: "Low fuel",
    field: "fuelPct",
    operator: "lt",
    value: 25,
    severity: "WARNING",
    enabled: true,
    isDefault: true,
    version: 1,
  },
  {
    _id: "very-low-fuel",
    name: "Very low fuel",
    field: "fuelPct",
    operator: "lt",
    value: 10,
    severity: "CRITICAL",
    enabled: true,
    isDefault: true,
    version: 1,
  },
  {
    _id: "service-overdue",
    name: "Service overdue",
    field: "daysSinceService",
    operator: "gt",
    value: 90,
    severity: "WARNING",
    enabled: true,
    isDefault: true,
    version: 1,
  },
  {
    _id: "fault-present",
    name: "Fault present",
    field: "faultCodes",
    operator: "notEmpty",
    severity: "CRITICAL",
    enabled: true,
    isDefault: true,
    version: 1,
  },
] as const;

const assetTypes = ["vehicle", "generator", "radio"] as const;

function utcDateOffset(now: Date, daysAgo: number): Date {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysAgo),
  );
}

function toIsoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function seedAsset(index: number, now: Date, rules: readonly Rule[]) {
  const id = `AST-${String(index).padStart(3, "0")}`;
  const type = assetTypes[(index - 1) % assetTypes.length] ?? "vehicle";
  const fuelPct =
    index === 1 ? 80 : index % 11 === 0 ? 8 : index % 5 === 0 ? 18 : 40 + (index % 40);
  const daysAgo = index === 1 ? 20 : index % 7 === 0 ? 95 : 30 + (index % 40);
  const lastServiceDate = utcDateOffset(now, daysAgo);
  const faultCodes = index !== 1 && index % 9 === 0 ? ["P0300"] : [];
  const evaluation = evaluate(
    {
      fuelPct,
      lastServiceDate: toIsoDate(lastServiceDate),
      faultCodes,
    },
    rules,
    now,
  );

  return {
    _id: id,
    type,
    location: {
      lat: 12.9 + index / 100,
      lng: 77.5 + index / 100,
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
  };
}

export async function seedDatabase(now: Date = new Date()): Promise<void> {
  for (const rule of defaultRules) {
    await RuleModel.updateOne(
      { _id: rule._id },
      { $setOnInsert: rule },
      { upsert: true, runValidators: true },
    );
  }

  const rules = await loadRules();

  for (let index = 1; index <= 50; index += 1) {
    const asset = seedAsset(index, now, rules);
    await AssetModel.updateOne(
      { _id: asset._id },
      { $setOnInsert: asset },
      { upsert: true, runValidators: true },
    );
  }

  const config = loadEnv();

  if (!config.seedDemoUsers) {
    return;
  }

  const demoUsers = [
    {
      email: "viewer@example.com",
      password: config.demoViewerPassword,
      role: "VIEWER" as const,
    },
    {
      email: "operator@example.com",
      password: config.demoOperatorPassword,
      role: "OPERATOR" as const,
    },
  ];

  for (const demoUser of demoUsers) {
    const existing = await UserModel.findOne({ email: demoUser.email }).lean();

    if (existing) {
      continue;
    }

    await UserModel.create({
      email: demoUser.email,
      passwordHash: await hashPassword(demoUser.password),
      role: demoUser.role,
    });
  }
}
