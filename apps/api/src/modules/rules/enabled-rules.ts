export type EnabledRuleSnapshot = {
  id: string;
  enabled: boolean;
};

export type EnabledRuleChange =
  | { type: "create"; enabled: boolean }
  | { type: "update"; id: string; enabled: boolean }
  | { type: "delete"; id: string };

export function wouldLeaveNoEnabledRule(
  rules: readonly EnabledRuleSnapshot[],
  change: EnabledRuleChange,
): boolean {
  const next = rules.map((rule) => ({ ...rule }));

  if (change.type === "create") {
    next.push({ id: "__new__", enabled: change.enabled });
  } else if (change.type === "update") {
    const current = next.find((rule) => rule.id === change.id);
    if (current) {
      current.enabled = change.enabled;
    }
  } else {
    const index = next.findIndex((rule) => rule.id === change.id);
    if (index >= 0) {
      next.splice(index, 1);
    }
  }

  return !next.some((rule) => rule.enabled);
}
