import type { EvaluationAsset, Rule } from "@asset-status/shared";
import { describe, expect, it } from "vitest";
import { evaluate } from "../src/domain/rules/evaluate.js";

const defaultRules: Rule[] = [
  {
    id: "low-fuel",
    name: "Low fuel",
    field: "fuelPct",
    operator: "lt",
    value: 25,
    severity: "WARNING",
    enabled: true,
  },
  {
    id: "very-low-fuel",
    name: "Very low fuel",
    field: "fuelPct",
    operator: "lt",
    value: 10,
    severity: "CRITICAL",
    enabled: true,
  },
  {
    id: "service-overdue",
    name: "Service overdue",
    field: "daysSinceService",
    operator: "gt",
    value: 90,
    severity: "WARNING",
    enabled: true,
  },
  {
    id: "fault-present",
    name: "Fault present",
    field: "faultCodes",
    operator: "notEmpty",
    severity: "CRITICAL",
    enabled: true,
  },
];

const now = new Date("2026-12-01T15:30:00.000Z");

function asset(overrides: Partial<EvaluationAsset> = {}): EvaluationAsset {
  return {
    fuelPct: 80,
    lastServiceDate: "2026-11-01",
    faultCodes: [],
    ...overrides,
  };
}

function utcNow(isoDate: string): Date {
  return new Date(`${isoDate}T12:00:00.000Z`);
}

describe("evaluate", () => {
  it("returns OK when no rule matches", () => {
    expect(evaluate(asset(), defaultRules, now)).toEqual({
      status: "OK",
      reasons: [],
    });
  });

  it("treats fuel 9.9 as critical and also matches the warning fuel rule", () => {
    const result = evaluate(asset({ fuelPct: 9.9 }), defaultRules, now);

    expect(result.status).toBe("CRITICAL");
    expect(result.reasons).toEqual([
      {
        ruleId: "very-low-fuel",
        severity: "CRITICAL",
        message: "Fuel is below 10%",
      },
      {
        ruleId: "low-fuel",
        severity: "WARNING",
        message: "Fuel is below 25%",
      },
    ]);
  });

  it("treats fuel 10 as warning only", () => {
    const result = evaluate(asset({ fuelPct: 10 }), defaultRules, now);

    expect(result).toEqual({
      status: "WARNING",
      reasons: [
        {
          ruleId: "low-fuel",
          severity: "WARNING",
          message: "Fuel is below 25%",
        },
      ],
    });
  });

  it("treats fuel 24.9 as warning", () => {
    const result = evaluate(asset({ fuelPct: 24.9 }), defaultRules, now);

    expect(result.status).toBe("WARNING");
    expect(result.reasons.map((reason) => reason.ruleId)).toEqual(["low-fuel"]);
  });

  it("treats fuel 25 as OK", () => {
    expect(evaluate(asset({ fuelPct: 25 }), defaultRules, now)).toEqual({
      status: "OK",
      reasons: [],
    });
  });

  it("treats fuel 0 as critical and fuel 100 as OK", () => {
    expect(evaluate(asset({ fuelPct: 0 }), defaultRules, now).status).toBe(
      "CRITICAL",
    );
    expect(evaluate(asset({ fuelPct: 100 }), defaultRules, now)).toEqual({
      status: "OK",
      reasons: [],
    });
  });

  it("does not mark service overdue at 90 UTC days", () => {
    const result = evaluate(
      asset({ lastServiceDate: "2026-09-01" }),
      defaultRules,
      utcNow("2026-11-30"),
    );

    expect(result).toEqual({
      status: "OK",
      reasons: [],
    });
  });

  it("marks service overdue at 91 UTC days", () => {
    const result = evaluate(
      asset({ lastServiceDate: "2026-09-01" }),
      defaultRules,
      utcNow("2026-12-01"),
    );

    expect(result).toEqual({
      status: "WARNING",
      reasons: [
        {
          ruleId: "service-overdue",
          severity: "WARNING",
          message: "Days since last service is greater than 90",
        },
      ],
    });
  });

  it("counts 29 February in a leap year when measuring service days", () => {
    const leapYearResult = evaluate(
      asset({ lastServiceDate: "2023-12-01" }),
      defaultRules,
      utcNow("2024-03-01"),
    );
    const nonLeapYearResult = evaluate(
      asset({ lastServiceDate: "2022-12-01" }),
      defaultRules,
      utcNow("2023-03-01"),
    );

    expect(leapYearResult.status).toBe("WARNING");
    expect(leapYearResult.reasons.map((reason) => reason.ruleId)).toEqual([
      "service-overdue",
    ]);
    expect(nonLeapYearResult).toEqual({
      status: "OK",
      reasons: [],
    });
  });

  it("uses the UTC calendar day of now rather than the local timezone", () => {
    const result = evaluate(
      asset({ lastServiceDate: "2026-09-01" }),
      defaultRules,
      new Date("2026-12-01T00:30:00.000Z"),
    );

    expect(result.status).toBe("WARNING");
  });

  it("returns every match sorted by severity then rule id", () => {
    const reversedRules = [...defaultRules].reverse();
    const result = evaluate(
      asset({ fuelPct: 9.9, faultCodes: ["P0300"] }),
      reversedRules,
      now,
    );

    expect(result.status).toBe("CRITICAL");
    expect(result.reasons.map((reason) => reason.severity)).toEqual([
      "CRITICAL",
      "CRITICAL",
      "WARNING",
    ]);
    expect(result.reasons.map((reason) => reason.ruleId)).toEqual([
      "fault-present",
      "very-low-fuel",
      "low-fuel",
    ]);
  });

  it("sorts equal-severity reasons by rule id", () => {
    const result = evaluate(
      asset({ fuelPct: 24.9, lastServiceDate: "2026-09-01" }),
      [...defaultRules].reverse(),
      utcNow("2026-12-01"),
    );

    expect(result.reasons.map((reason) => reason.severity)).toEqual([
      "WARNING",
      "WARNING",
    ]);
    expect(result.reasons.map((reason) => reason.ruleId)).toEqual([
      "low-fuel",
      "service-overdue",
    ]);
  });

  it("ignores disabled rules", () => {
    const rules = defaultRules.map((rule) =>
      rule.id === "low-fuel" ? { ...rule, enabled: false } : rule,
    );

    expect(evaluate(asset({ fuelPct: 24.9 }), rules, now)).toEqual({
      status: "OK",
      reasons: [],
    });
  });

  it("is deterministic for the same asset, rules and now", () => {
    const input = asset({ fuelPct: 9.9, faultCodes: ["P0300"] });

    expect(evaluate(input, defaultRules, now)).toEqual(
      evaluate(input, defaultRules, now),
    );
  });

  it("does not include today's day count in a service reason", () => {
    const result = evaluate(
      asset({ lastServiceDate: "2026-09-01" }),
      defaultRules,
      utcNow("2026-12-01"),
    );

    expect(result.reasons[0]?.message).toBe(
      "Days since last service is greater than 90",
    );
    expect(result.reasons[0]?.message).not.toMatch(/91/);
  });

  it("rejects a future last service date", () => {
    expect(() =>
      evaluate(asset({ lastServiceDate: "2026-12-02" }), defaultRules, now),
    ).toThrow();
  });
});
