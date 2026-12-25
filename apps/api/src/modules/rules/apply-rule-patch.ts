import { ruleSchema, type Rule, type RulePatch } from "@asset-status/shared";

export function applyRulePatch(current: Rule, patch: RulePatch): Rule {
  const merged: Record<string, unknown> = {
    id: current.id,
    name: patch.name ?? current.name,
    field: patch.field ?? current.field,
    operator: patch.operator ?? current.operator,
    severity: patch.severity ?? current.severity,
    enabled: patch.enabled ?? current.enabled,
  };

  const description = patch.description ?? current.description;
  if (description !== undefined) {
    merged.description = description;
  }

  if (merged.field !== "faultCodes") {
    const value = patch.value ?? ("value" in current ? current.value : undefined);
    if (value !== undefined) {
      merged.value = value;
    }
  }

  return ruleSchema.parse(merged);
}
