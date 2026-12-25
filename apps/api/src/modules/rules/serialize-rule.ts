import { ruleSchema } from "@asset-status/shared";

export type StoredRuleDocument = {
  _id: string;
  name: string;
  field: string;
  operator: string;
  value?: number | null;
  severity: string;
  description?: string | null;
  enabled: boolean;
  isDefault: boolean;
  version: number;
};

export function serializeRule(document: StoredRuleDocument) {
  const rule: Record<string, unknown> = {
    id: document._id,
    name: document.name,
    field: document.field,
    operator: document.operator,
    severity: document.severity,
    enabled: document.enabled,
  };

  if (document.value !== undefined && document.value !== null) {
    rule.value = document.value;
  }

  if (document.description !== undefined && document.description !== null) {
    rule.description = document.description;
  }

  const parsed = ruleSchema.parse(rule);

  if (!Number.isInteger(document.version) || document.version < 1) {
    throw new Error("Stored rule version is invalid");
  }

  return {
    ...parsed,
    isDefault: document.isDefault,
    version: document.version,
  };
}
