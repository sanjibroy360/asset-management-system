import {
  rulesCollectionSchema,
  type Rule,
} from "@asset-status/shared";
import type { ClientSession } from "mongoose";
import { RuleModel } from "../../db/models/rule.js";

function toRule(document: {
  _id: string;
  name: string;
  field: string;
  operator: string;
  value?: number | null;
  severity: string;
  description?: string | null;
  enabled: boolean;
}): unknown {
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

  return rule;
}

export async function loadRules(session?: ClientSession): Promise<Rule[]> {
  const query = RuleModel.find();

  if (session) {
    query.session(session);
  }

  const documents = await query.lean();
  const rules = rulesCollectionSchema.parse(documents.map(toRule));

  if (!rules.some((rule) => rule.enabled)) {
    throw new Error("At least one enabled rule is required");
  }

  return rules;
}
