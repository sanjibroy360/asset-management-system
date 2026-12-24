import { describe, expect, it } from "vitest";
import { ruleSchema, rulesCollectionSchema } from "../src/index.js";

const lowFuelRule = {
  id: "low-fuel",
  name: "Low fuel",
  field: "fuelPct",
  operator: "lt",
  value: 25,
  severity: "WARNING",
  enabled: true,
} as const;

const veryLowFuelRule = {
  id: "very-low-fuel",
  name: "Very low fuel",
  field: "fuelPct",
  operator: "lt",
  value: 10,
  severity: "CRITICAL",
  enabled: true,
} as const;

const serviceOverdueRule = {
  id: "service-overdue",
  name: "Service overdue",
  field: "daysSinceService",
  operator: "gt",
  value: 90,
  severity: "WARNING",
  enabled: true,
} as const;

const faultPresentRule = {
  id: "fault-present",
  name: "Fault present",
  field: "faultCodes",
  operator: "notEmpty",
  severity: "CRITICAL",
  enabled: true,
} as const;

describe("ruleSchema", () => {
  it("accepts each default-shaped rule", () => {
    expect(ruleSchema.parse(lowFuelRule)).toEqual(lowFuelRule);
    expect(ruleSchema.parse(veryLowFuelRule)).toEqual(veryLowFuelRule);
    expect(ruleSchema.parse(serviceOverdueRule)).toEqual(serviceOverdueRule);
    expect(ruleSchema.parse(faultPresentRule)).toEqual(faultPresentRule);
  });

  it("accepts an optional description of 500 characters", () => {
    const rule = {
      ...lowFuelRule,
      description: "a".repeat(500),
    };

    expect(ruleSchema.parse(rule)).toEqual(rule);
  });

  it("rejects a description longer than 500 characters", () => {
    expect(() =>
      ruleSchema.parse({
        ...lowFuelRule,
        description: "a".repeat(501),
      }),
    ).toThrow();
  });

  it("rejects an unknown field", () => {
    expect(() =>
      ruleSchema.parse({
        ...lowFuelRule,
        field: "location",
      }),
    ).toThrow();
  });

  it("rejects a numeric operator on fault codes", () => {
    expect(() =>
      ruleSchema.parse({
        ...faultPresentRule,
        operator: "gt",
        value: 1,
      }),
    ).toThrow();
  });

  it("rejects notEmpty on a numeric field", () => {
    expect(() =>
      ruleSchema.parse({
        id: "low-fuel",
        name: "Low fuel",
        field: "fuelPct",
        operator: "notEmpty",
        severity: "WARNING",
        enabled: true,
      }),
    ).toThrow();
  });

  it("rejects a comparison rule without a value", () => {
    const withoutValue = {
      id: lowFuelRule.id,
      name: lowFuelRule.name,
      field: lowFuelRule.field,
      operator: lowFuelRule.operator,
      severity: lowFuelRule.severity,
      enabled: lowFuelRule.enabled,
    };

    expect(() => ruleSchema.parse(withoutValue)).toThrow();
  });

  it("rejects notEmpty when a value is present", () => {
    expect(() =>
      ruleSchema.parse({
        ...faultPresentRule,
        value: 1,
      }),
    ).toThrow();
  });

  it("rejects a fuel value outside 0 to 100", () => {
    expect(() => ruleSchema.parse({ ...lowFuelRule, value: -0.1 })).toThrow();
    expect(() => ruleSchema.parse({ ...lowFuelRule, value: 100.1 })).toThrow();
  });

  it("accepts fuel boundary values 0 and 100", () => {
    expect(ruleSchema.parse({ ...lowFuelRule, value: 0 })).toEqual({
      ...lowFuelRule,
      value: 0,
    });
    expect(ruleSchema.parse({ ...lowFuelRule, value: 100 })).toEqual({
      ...lowFuelRule,
      value: 100,
    });
  });

  it("rejects a days value that is negative or not a whole number", () => {
    expect(() =>
      ruleSchema.parse({ ...serviceOverdueRule, value: -1 }),
    ).toThrow();
    expect(() =>
      ruleSchema.parse({ ...serviceOverdueRule, value: 90.5 }),
    ).toThrow();
  });

  it("rejects an empty name or a name longer than 80 characters", () => {
    expect(() => ruleSchema.parse({ ...lowFuelRule, name: "" })).toThrow();
    expect(() =>
      ruleSchema.parse({ ...lowFuelRule, name: "a".repeat(81) }),
    ).toThrow();
  });

  it("rejects an unknown extra property", () => {
    expect(() =>
      ruleSchema.parse({
        ...lowFuelRule,
        isDefault: true,
      }),
    ).toThrow();
  });
});

describe("rulesCollectionSchema", () => {
  it("accepts the four default-shaped rules", () => {
    const rules = [
      lowFuelRule,
      veryLowFuelRule,
      serviceOverdueRule,
      faultPresentRule,
    ];

    expect(rulesCollectionSchema.parse(rules)).toEqual(rules);
  });

  it("rejects an empty rules array", () => {
    expect(() => rulesCollectionSchema.parse([])).toThrow();
  });

  it("rejects duplicate rule IDs", () => {
    expect(() =>
      rulesCollectionSchema.parse([
        lowFuelRule,
        { ...veryLowFuelRule, id: "low-fuel" },
      ]),
    ).toThrow();
  });

  it("rejects a collection that contains one invalid rule", () => {
    expect(() =>
      rulesCollectionSchema.parse([
        lowFuelRule,
        { ...serviceOverdueRule, value: 90.5 },
      ]),
    ).toThrow();
  });
});
