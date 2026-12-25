import type { EvaluationAsset, Rule } from "@asset-status/shared";
import { daysSinceService } from "./days-since-service.js";

export type Status = "OK" | "WARNING" | "CRITICAL";

export type EvaluationReason = {
  ruleId: string;
  severity: "WARNING" | "CRITICAL";
  message: string;
};

export type EvaluationResult = {
  status: Status;
  reasons: EvaluationReason[];
};

const severityRank = {
  WARNING: 1,
  CRITICAL: 2,
} as const;

export function evaluate(
  asset: EvaluationAsset,
  rules: readonly Rule[],
  now: Date,
): EvaluationResult {
  const days = daysSinceService(asset.lastServiceDate, now);

  if (days < 0) {
    throw new Error("lastServiceDate must not be in the future");
  }

  const reasons = rules
    .filter((rule) => rule.enabled && matches(rule, asset, days))
    .map((rule) => ({
      ruleId: rule.id,
      severity: rule.severity,
      message: ruleMessage(rule),
    }))
    .sort(compareReasons);

  return {
    status: highestStatus(reasons),
    reasons,
  };
}

function matches(rule: Rule, asset: EvaluationAsset, days: number): boolean {
  if (rule.field === "faultCodes") {
    return asset.faultCodes.length > 0;
  }

  const actual = rule.field === "fuelPct" ? asset.fuelPct : days;

  switch (rule.operator) {
    case "lt":
      return actual < rule.value;
    case "lte":
      return actual <= rule.value;
    case "gt":
      return actual > rule.value;
    case "gte":
      return actual >= rule.value;
  }
}

function ruleMessage(rule: Rule): string {
  if (rule.field === "faultCodes") {
    return "Fault codes are present";
  }

  const subject =
    rule.field === "fuelPct" ? "Fuel" : "Days since last service";
  const unit = rule.field === "fuelPct" ? "%" : "";

  switch (rule.operator) {
    case "lt":
      return `${subject} is below ${rule.value}${unit}`;
    case "lte":
      return `${subject} is at most ${rule.value}${unit}`;
    case "gt":
      return `${subject} is greater than ${rule.value}${unit}`;
    case "gte":
      return `${subject} is at least ${rule.value}${unit}`;
  }
}

function compareReasons(left: EvaluationReason, right: EvaluationReason): number {
  const severityDifference =
    severityRank[right.severity] - severityRank[left.severity];

  if (severityDifference !== 0) {
    return severityDifference;
  }

  return left.ruleId.localeCompare(right.ruleId);
}

function highestStatus(reasons: readonly EvaluationReason[]): Status {
  if (reasons.some((reason) => reason.severity === "CRITICAL")) {
    return "CRITICAL";
  }

  if (reasons.length > 0) {
    return "WARNING";
  }

  return "OK";
}
