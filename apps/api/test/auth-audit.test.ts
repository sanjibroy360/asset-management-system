import { describe, expect, it } from "vitest";
import {
  loginFailedAudit,
  loginSucceededAudit,
  logoutAudit,
} from "../src/modules/auth/auth-audit.js";
import { scrubAuditValue } from "../src/modules/audit/write-audit.js";

describe("authentication audit payloads", () => {
  it("records a successful login against the signed-in user", () => {
    const entry = loginSucceededAudit(
      { id: "user-1", email: "operator@example.com" },
      "req-1",
    );

    expect(entry).toEqual({
      actor: { id: "user-1", email: "operator@example.com" },
      action: "auth.login_succeeded",
      entityType: "user",
      entityId: "user-1",
      attemptedEmail: null,
      before: null,
      after: { email: "operator@example.com" },
      requestId: "req-1",
    });
  });

  it("records a failed login for a known email with the matched account", () => {
    const entry = loginFailedAudit({
      attemptedEmail: " Operator@Example.com ",
      actorId: "user-2",
      actorEmail: "operator@example.com",
      requestId: "req-2",
    });

    expect(entry.actor).toEqual({
      id: "user-2",
      email: "operator@example.com",
    });
    expect(entry.action).toBe("auth.login_failed");
    expect(entry.attemptedEmail).toBe("operator@example.com");
    expect(entry.entityId).toBe("user-2");
  });

  it("records a failed login for an unknown email with a null actor", () => {
    const entry = loginFailedAudit({
      attemptedEmail: `${"a".repeat(300)}@example.com`,
      actorId: null,
      actorEmail: null,
      requestId: "req-3",
    });

    expect(entry.actor).toEqual({ id: null, email: null });
    expect(entry.entityId).toBeNull();
    expect(entry.attemptedEmail).toHaveLength(254);
  });

  it("records logout for the signed-in user", () => {
    const entry = logoutAudit(
      { id: "user-1", email: "viewer@example.com" },
      "req-4",
    );

    expect(entry.action).toBe("auth.logout");
    expect(entry.actor).toEqual({
      id: "user-1",
      email: "viewer@example.com",
    });
    expect(entry.entityId).toBe("user-1");
  });

  it("never keeps passwords or tokens on authentication audit snapshots", () => {
    expect(
      scrubAuditValue({
        email: "viewer@example.com",
        password: "secret",
        token: "abc",
      }),
    ).toEqual({ email: "viewer@example.com" });
  });
});
