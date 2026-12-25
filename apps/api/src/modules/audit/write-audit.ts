import type { ClientSession } from "mongoose";
import { AuditLogModel } from "../../db/models/audit-log.js";

const blockedKeys = new Set([
  "password",
  "passwordHash",
  "token",
  "authorization",
  "cookie",
]);

export type AuditActor = {
  id: string | null;
  email: string | null;
};

export type AuditWrite = {
  at?: Date;
  actor: AuditActor;
  action: string;
  entityType: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  attemptedEmail?: string | null;
  requestId: string | null;
};

export function scrubAuditValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(scrubAuditValue);
  }

  if (typeof value !== "object" || value === null) {
    return value;
  }

  const cleaned: Record<string, unknown> = {};

  for (const [key, nested] of Object.entries(value)) {
    if (blockedKeys.has(key)) {
      continue;
    }

    cleaned[key] = scrubAuditValue(nested);
  }

  return cleaned;
}

export async function writeAudit(
  entry: AuditWrite,
  session?: ClientSession,
): Promise<void> {
  const row = {
    at: entry.at ?? new Date(),
    actorId: entry.actor.id,
    actorEmail: entry.actor.email,
    attemptedEmail: entry.attemptedEmail ?? null,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    before: scrubAuditValue(entry.before),
    after: scrubAuditValue(entry.after),
    requestId: entry.requestId,
  };

  if (session) {
    await AuditLogModel.create([row], { session });
    return;
  }

  await AuditLogModel.create(row);
}
