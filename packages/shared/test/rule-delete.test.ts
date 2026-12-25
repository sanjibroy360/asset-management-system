import { describe, expect, it } from "vitest";
import { ruleDeleteSchema } from "../src/index.js";

describe("ruleDeleteSchema", () => {
  it("accepts a versioned delete payload", () => {
    expect(ruleDeleteSchema.parse({ version: 2 })).toEqual({ version: 2 });
  });

  it("rejects a missing version, isDefault and unknown fields", () => {
    expect(() => ruleDeleteSchema.parse({})).toThrow();
    expect(() =>
      ruleDeleteSchema.parse({ version: 1, isDefault: false }),
    ).toThrow();
    expect(() => ruleDeleteSchema.parse({ version: 1, extra: true })).toThrow();
  });
});
