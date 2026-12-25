import { describe, expect, it } from "vitest";
import { scrubAuditValue } from "../src/modules/audit/write-audit.js";

describe("scrubAuditValue", () => {
  it("removes passwords, hashes and tokens from nested snapshots", () => {
    expect(
      scrubAuditValue({
        email: "operator@example.com",
        password: "secret",
        passwordHash: "hash",
        nested: { token: "abc", authorization: "Bearer x", fuelPct: 18 },
      }),
    ).toEqual({
      email: "operator@example.com",
      nested: { fuelPct: 18 },
    });
  });
});
