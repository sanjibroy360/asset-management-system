import { describe, expect, it } from "vitest";
import { serializeRule } from "../src/modules/rules/serialize-rule.js";

describe("serializeRule", () => {
  it("maps a stored fuel rule and keeps default metadata", () => {
    expect(
      serializeRule({
        _id: "low-fuel",
        name: "Low fuel",
        field: "fuelPct",
        operator: "lt",
        value: 25,
        severity: "WARNING",
        enabled: true,
        isDefault: true,
        version: 1,
      }),
    ).toEqual({
      id: "low-fuel",
      name: "Low fuel",
      field: "fuelPct",
      operator: "lt",
      value: 25,
      severity: "WARNING",
      enabled: true,
      isDefault: true,
      version: 1,
    });
  });

  it("omits a missing fault-rule value", () => {
    expect(
      serializeRule({
        _id: "fault-present",
        name: "Fault present",
        field: "faultCodes",
        operator: "notEmpty",
        severity: "CRITICAL",
        enabled: true,
        isDefault: true,
        version: 2,
      }),
    ).toEqual({
      id: "fault-present",
      name: "Fault present",
      field: "faultCodes",
      operator: "notEmpty",
      severity: "CRITICAL",
      enabled: true,
      isDefault: true,
      version: 2,
    });
  });

  it("rejects an invalid stored rule", () => {
    expect(() =>
      serializeRule({
        _id: "low-fuel",
        name: "Low fuel",
        field: "fuelPct",
        operator: "lt",
        value: 200,
        severity: "WARNING",
        enabled: true,
        isDefault: true,
        version: 1,
      }),
    ).toThrow();
  });
});
