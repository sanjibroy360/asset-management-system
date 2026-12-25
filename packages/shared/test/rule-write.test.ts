import { describe, expect, it } from "vitest";
import { ruleCreateSchema } from "../src/index.js";

const customRule = {
  id: "high-fuel-watch",
  name: "High fuel watch",
  field: "fuelPct",
  operator: "gte",
  value: 90,
  severity: "WARNING",
  enabled: true,
} as const;

describe("ruleCreateSchema", () => {
  it("accepts a valid create payload", () => {
    expect(ruleCreateSchema.parse(customRule)).toEqual(customRule);
  });

  it("rejects unknown fields and isDefault", () => {
    expect(() =>
      ruleCreateSchema.parse({
        ...customRule,
        isDefault: false,
      }),
    ).toThrow();
    expect(() =>
      ruleCreateSchema.parse({
        ...customRule,
        extra: true,
      }),
    ).toThrow();
  });
});
