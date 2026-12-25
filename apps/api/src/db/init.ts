import mongoose from "mongoose";
import { AssetModel } from "./models/asset.js";
import { AuditLogModel } from "./models/audit-log.js";
import { RuleModel } from "./models/rule.js";
import { UserModel } from "./models/user.js";

const assetValidator = {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "_id",
      "type",
      "location",
      "fuelPct",
      "lastServiceDate",
      "faultCodes",
      "status",
      "statusReasons",
      "source",
      "version",
    ],
    properties: {
      _id: { bsonType: "string" },
      type: { enum: ["vehicle", "generator", "radio"] },
      location: {
        bsonType: "object",
        required: ["lat", "lng"],
        properties: {
          lat: { bsonType: ["double", "int", "long"], minimum: -90, maximum: 90 },
          lng: {
            bsonType: ["double", "int", "long"],
            minimum: -180,
            maximum: 180,
          },
        },
      },
      fuelPct: { bsonType: ["double", "int", "long"], minimum: 0, maximum: 100 },
      lastServiceDate: { bsonType: "date" },
      faultCodes: {
        bsonType: "array",
        items: { bsonType: "string", minLength: 1 },
      },
      status: { enum: ["OK", "WARNING", "CRITICAL"] },
      observedAt: { bsonType: ["date", "null"] },
      version: { bsonType: ["int", "long"], minimum: 1 },
    },
  },
};

const auditValidator = {
  $jsonSchema: {
    bsonType: "object",
    required: ["at", "action", "entityType"],
    properties: {
      at: { bsonType: "date" },
      actorId: { bsonType: ["string", "null"] },
      actorEmail: { bsonType: ["string", "null"] },
      action: { bsonType: "string" },
      entityType: { bsonType: "string" },
      entityId: { bsonType: ["string", "null"] },
    },
  },
};

const userValidator = {
  $jsonSchema: {
    bsonType: "object",
    required: ["email", "passwordHash", "role"],
    properties: {
      email: { bsonType: "string", minLength: 3 },
      passwordHash: { bsonType: "string", minLength: 1 },
      role: { enum: ["VIEWER", "OPERATOR"] },
    },
  },
};

const ruleValidator = {
  $jsonSchema: {
    bsonType: "object",
    required: ["_id", "name", "field", "operator", "severity", "enabled", "isDefault", "version"],
    properties: {
      _id: { bsonType: "string" },
      name: { bsonType: "string", minLength: 1, maxLength: 80 },
      description: { bsonType: "string", maxLength: 500 },
      field: { enum: ["fuelPct", "daysSinceService", "faultCodes"] },
      severity: { enum: ["WARNING", "CRITICAL"] },
      enabled: { bsonType: "bool" },
      isDefault: { bsonType: "bool" },
      version: { bsonType: ["int", "long"], minimum: 1 },
    },
    oneOf: [
      {
        properties: {
          field: { enum: ["fuelPct"] },
          operator: { enum: ["lt", "lte", "gt", "gte"] },
          value: { bsonType: ["double", "int", "long"], minimum: 0, maximum: 100 },
        },
        required: ["value"],
      },
      {
        properties: {
          field: { enum: ["daysSinceService"] },
          operator: { enum: ["lt", "lte", "gt", "gte"] },
          value: { bsonType: ["int", "long"], minimum: 0 },
        },
        required: ["value"],
      },
      {
        properties: {
          field: { enum: ["faultCodes"] },
          operator: { enum: ["notEmpty"] },
        },
      },
    ],
  },
};

async function ensureCollection(
  name: string,
  validator: Record<string, unknown>,
): Promise<void> {
  const db = mongoose.connection.db;

  if (!db) {
    throw new Error("Database connection is not ready");
  }

  try {
    await db.createCollection(name, {
      validator,
      validationLevel: "strict",
      validationAction: "error",
    });
  } catch (error) {
    const alreadyExists =
      typeof error === "object" &&
      error !== null &&
      "codeName" in error &&
      error.codeName === "NamespaceExists";

    if (!alreadyExists) {
      throw error;
    }
  }

  await db.command({
    collMod: name,
    validator,
    validationLevel: "strict",
    validationAction: "error",
  });
}

export async function initDatabase(): Promise<void> {
  await ensureCollection("assets", assetValidator);
  await ensureCollection("rules", ruleValidator);
  await ensureCollection("users", userValidator);
  await ensureCollection("auditlogs", auditValidator);
  await AssetModel.createIndexes();
  await RuleModel.createIndexes();
  await UserModel.createIndexes();
  await AuditLogModel.createIndexes();
}
