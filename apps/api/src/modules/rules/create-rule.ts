import { ruleCreateSchema } from "@asset-status/shared";
import { RuleModel } from "../../db/models/rule.js";
import { withTransaction } from "../../db/transaction.js";
import { AppError } from "../../http/errors.js";
import { writeAudit, type AuditActor } from "../audit/write-audit.js";
import { wouldLeaveNoEnabledRule } from "./enabled-rules.js";
import { withRuleWriteLock } from "./rule-write-lock.js";
import { serializeRule } from "./serialize-rule.js";

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export async function createRule(
  input: unknown,
  actor: AuditActor,
  requestId: string | null,
) {
  const rule = ruleCreateSchema.parse(input);

  return withRuleWriteLock(async () => {
    return withTransaction(async (session) => {
      const existing = await RuleModel.find().session(session).lean();

      if (existing.some((document) => document._id === rule.id)) {
        throw new AppError(409, "DUPLICATE_ID", "Rule id already exists");
      }

      if (
        wouldLeaveNoEnabledRule(
          existing.map((document) => ({
            id: document._id,
            enabled: document.enabled,
          })),
          { type: "create", enabled: rule.enabled },
        )
      ) {
        throw new AppError(
          409,
          "LAST_ENABLED_RULE",
          "At least one enabled rule is required",
        );
      }

      const document = {
        _id: rule.id,
        name: rule.name,
        field: rule.field,
        operator: rule.operator,
        severity: rule.severity,
        enabled: rule.enabled,
        isDefault: false,
        version: 1,
        ...("value" in rule ? { value: rule.value } : {}),
        ...(rule.description !== undefined ? { description: rule.description } : {}),
      };

      try {
        await RuleModel.create([document], { session });
      } catch (error) {
        if (isDuplicateKeyError(error)) {
          throw new AppError(409, "DUPLICATE_ID", "Rule id already exists");
        }

        throw error;
      }

      const created = await RuleModel.findById(rule.id).session(session).lean();

      if (!created) {
        throw new AppError(503, "RULES_INVALID", "Stored rules are invalid");
      }

      const serialized = serializeRule(created);
      await writeAudit(
        {
          actor,
          action: "rule.created",
          entityType: "rule",
          entityId: rule.id,
          before: null,
          after: serialized,
          requestId,
        },
        session,
      );

      return serialized;
    });
  });
}
