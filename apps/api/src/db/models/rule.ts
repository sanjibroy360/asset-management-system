import { Schema, model } from "mongoose";

const ruleSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, minlength: 1, maxlength: 80 },
    field: {
      type: String,
      required: true,
      enum: ["fuelPct", "daysSinceService", "faultCodes"],
    },
    operator: {
      type: String,
      required: true,
      enum: ["lt", "lte", "gt", "gte", "notEmpty"],
    },
    value: { type: Number },
    severity: { type: String, required: true, enum: ["WARNING", "CRITICAL"] },
    description: { type: String, maxlength: 500 },
    enabled: { type: Boolean, required: true },
    isDefault: { type: Boolean, required: true },
    version: { type: Number, required: true, min: 1 },
  },
  {
    versionKey: false,
    strict: "throw",
    collection: "rules",
  },
);

export const RuleModel = model("Rule", ruleSchema);
