import { rulePatchSchema } from "@asset-status/shared";
import { RuleModel } from "../../db/models/rule.js";
import { withTransaction } from "../../db/transaction.js";
import { AppError } from "../../http/errors.js";
import { writeAudit, type AuditActor } from "../audit/write-audit.js";
import { applyRulePatch } from "./apply-rule-patch.js";
import { wouldLeaveNoEnabledRule } from "./enabled-rules.js";
import { withRuleWriteLock } from "./rule-write-lock.js";
import { serializeRule } from "./serialize-rule.js";

export async function updateRule(
  ruleId: string,
  input: unknown,
  actor: AuditActor,
  requestId: string | null,
) {
  const patch = rulePatchSchema.parse(input);

  return withRuleWriteLock(async () => {
    return withTransaction(async (session) => {
      const current = await RuleModel.findById(ruleId).session(session).lean();

      if (!current) {
        throw new AppError(404, "NOT_FOUND", "Rule not found");
      }

      if (current.version !== patch.version) {
        throw new AppError(409, "STALE_VERSION", "Rule version is stale");
      }

      const existing = await RuleModel.find().session(session).lean();
      const nextRule = applyRulePatch(serializeRule(current), patch);

      if (
        wouldLeaveNoEnabledRule(
          existing.map((document) => ({
            id: document._id,
            enabled: document.enabled,
          })),
          { type: "update", id: ruleId, enabled: nextRule.enabled },
        )
      ) {
        throw new AppError(
          409,
          "LAST_ENABLED_RULE",
          "At least one enabled rule is required",
        );
      }

      const update: Record<string, unknown> = {
        $set: {
          name: nextRule.name,
          field: nextRule.field,
          operator: nextRule.operator,
          severity: nextRule.severity,
          enabled: nextRule.enabled,
          ...(nextRule.description !== undefined
            ? { description: nextRule.description }
            : {}),
          ...("value" in nextRule ? { value: nextRule.value } : {}),
        },
        $inc: { version: 1 },
      };

      if (!("value" in nextRule)) {
        update.$unset = { value: "" };
      }

      if (nextRule.description === undefined) {
        update.$unset = {
          ...(typeof update.$unset === "object" && update.$unset !== null
            ? update.$unset
            : {}),
          description: "",
        };
      }

      const updated = await RuleModel.findOneAndUpdate(
        { _id: ruleId, version: patch.version },
        update,
        { returnDocument: "after", runValidators: true, session },
      ).lean();

      if (!updated) {
        const stillExists = await RuleModel.exists({ _id: ruleId }).session(
          session,
        );
        if (!stillExists) {
          throw new AppError(404, "NOT_FOUND", "Rule not found");
        }

        throw new AppError(409, "STALE_VERSION", "Rule version is stale");
      }

      const serialized = serializeRule(updated);
      await writeAudit(
        {
          actor,
          action: "rule.updated",
          entityType: "rule",
          entityId: ruleId,
          before: serializeRule(current),
          after: serialized,
          requestId,
        },
        session,
      );

      return serialized;
    });
  });
}
