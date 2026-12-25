import { Schema, model } from "mongoose";

const statusReasonSchema = new Schema(
  {
    ruleId: { type: String, required: true },
    severity: { type: String, required: true, enum: ["WARNING", "CRITICAL"] },
    message: { type: String, required: true },
  },
  { _id: false, strict: "throw" },
);

const assetSchema = new Schema(
  {
    _id: { type: String, required: true },
    type: {
      type: String,
      required: true,
      enum: ["vehicle", "generator", "radio"],
    },
    location: {
      lat: { type: Number, required: true, min: -90, max: 90 },
      lng: { type: Number, required: true, min: -180, max: 180 },
    },
    fuelPct: { type: Number, required: true, min: 0, max: 100 },
    lastServiceDate: { type: Date, required: true },
    faultCodes: {
      type: [String],
      required: true,
      validate: {
        validator: (codes: string[]) =>
          codes.every((code) => code.trim().length > 0),
      },
    },
    status: {
      type: String,
      required: true,
      enum: ["OK", "WARNING", "CRITICAL"],
    },
    statusReasons: { type: [statusReasonSchema], required: true },
    observedAt: { type: Date, required: true },
    source: { type: String, required: true },
    version: { type: Number, required: true, min: 1 },
    deletedAt: { type: Date, default: null },
  },
  {
    versionKey: false,
    timestamps: true,
    strict: "throw",
    collection: "assets",
  },
);

assetSchema.index({ deletedAt: 1, status: 1, _id: 1 });
assetSchema.index({ deletedAt: 1, type: 1, _id: 1 });
assetSchema.index({ deletedAt: 1, status: 1, type: 1, _id: 1 });
assetSchema.index({ deletedAt: 1, _id: 1 });

export const AssetModel = model("Asset", assetSchema);
