import { describe, expect, it } from "vitest";
import { applyRulePatch } from "../src/modules/rules/apply-rule-patch.js";

const lowFuelRule = {
  id: "low-fuel",
  name: "Low fuel",
  field: "fuelPct" as const,
  operator: "lt" as const,
  value: 25,
  severity: "WARNING" as const,
  enabled: true,
};

describe("applyRulePatch", () => {
  it("keeps the immutable id and applies a partial update", () => {
    expect(
      applyRulePatch(lowFuelRule, {
        version: 1,
        name: "Low fuel edited",
        value: 20,
      }),
    ).toEqual({
      ...lowFuelRule,
      name: "Low fuel edited",
      value: 20,
    });
  });

  it("drops value when the patched rule becomes a fault-code rule", () => {
    expect(
      applyRulePatch(lowFuelRule, {
        version: 1,
        field: "faultCodes",
        operator: "notEmpty",
      }),
    ).toEqual({
      id: "low-fuel",
      name: "Low fuel",
      field: "faultCodes",
      operator: "notEmpty",
      severity: "WARNING",
      enabled: true,
    });
  });

  it("rejects a merged rule that is invalid", () => {
    expect(() =>
      applyRulePatch(lowFuelRule, {
        version: 1,
        value: 200,
      }),
    ).toThrow();
  });
});
