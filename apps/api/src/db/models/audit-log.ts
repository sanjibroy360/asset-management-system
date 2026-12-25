import { Schema, model } from "mongoose";

const auditLogSchema = new Schema(
  {
    at: { type: Date, required: true },
    actorId: { type: String, default: null },
    actorEmail: { type: String, default: null },
    attemptedEmail: { type: String, default: null },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: String, default: null },
    before: { type: Schema.Types.Mixed, default: null },
    after: { type: Schema.Types.Mixed, default: null },
    requestId: { type: String, default: null },
  },
  {
    versionKey: false,
    strict: "throw",
    collection: "auditlogs",
  },
);

auditLogSchema.index({ at: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1, at: -1 });

export const AuditLogModel = model("AuditLog", auditLogSchema);
