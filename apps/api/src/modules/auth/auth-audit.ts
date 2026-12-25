import type { AuditWrite } from "../audit/write-audit.js";
import { limitAttemptedEmail } from "./login-limit.js";

export type AuthAuditUser = {
  id: string;
  email: string;
};

export function loginSucceededAudit(
  user: AuthAuditUser,
  requestId: string | null,
): AuditWrite {
  return {
    actor: { id: user.id, email: user.email },
    action: "auth.login_succeeded",
    entityType: "user",
    entityId: user.id,
    attemptedEmail: null,
    before: null,
    after: { email: user.email },
    requestId,
  };
}

export function loginFailedAudit(input: {
  attemptedEmail: string;
  actorId: string | null;
  actorEmail: string | null;
  requestId: string | null;
}): AuditWrite {
  const attemptedEmail = limitAttemptedEmail(
    input.attemptedEmail.trim().toLowerCase(),
  );

  return {
    actor: { id: input.actorId, email: input.actorEmail },
    action: "auth.login_failed",
    entityType: "user",
    entityId: input.actorId,
    attemptedEmail,
    before: null,
    after: { attemptedEmail },
    requestId: input.requestId,
  };
}

export function logoutAudit(
  user: AuthAuditUser,
  requestId: string | null,
): AuditWrite {
  return {
    actor: { id: user.id, email: user.email },
    action: "auth.logout",
    entityType: "user",
    entityId: user.id,
    attemptedEmail: null,
    before: null,
    after: null,
    requestId,
  };
}
