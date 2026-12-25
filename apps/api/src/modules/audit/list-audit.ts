import { AuditLogModel } from "../../db/models/audit-log.js";

export async function listAudit() {
  const rows = await AuditLogModel.find()
    .sort({ at: -1, _id: -1 })
    .lean();

  return {
    items: rows.map((row) => ({
      id: String(row._id),
      at: row.at.toISOString(),
      actorEmail: row.actorEmail,
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
    })),
  };
}
