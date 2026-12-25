import { ruleDeleteSchema } from "@asset-status/shared";
import { RuleModel } from "../../db/models/rule.js";
import { withTransaction } from "../../db/transaction.js";
import { AppError } from "../../http/errors.js";
import { writeAudit, type AuditActor } from "../audit/write-audit.js";
import { refuseDefaultRuleDelete } from "./delete-rule-guard.js";
import { wouldLeaveNoEnabledRule } from "./enabled-rules.js";
import { withRuleWriteLock } from "./rule-write-lock.js";
import { serializeRule } from "./serialize-rule.js";

export async function deleteRule(
  ruleId: string,
  input: unknown,
  actor: AuditActor,
  requestId: string | null,
) {
  const payload = ruleDeleteSchema.parse(input);

  return withRuleWriteLock(async () => {
    return withTransaction(async (session) => {
      const current = await RuleModel.findById(ruleId).session(session).lean();

      if (!current) {
        throw new AppError(404, "NOT_FOUND", "Rule not found");
      }

      if (refuseDefaultRuleDelete(current.isDefault)) {
        throw new AppError(409, "DEFAULT_RULE", "Default rules cannot be deleted");
      }

      if (current.version !== payload.version) {
        throw new AppError(409, "STALE_VERSION", "Rule version is stale");
      }

      const existing = await RuleModel.find().session(session).lean();

      if (
        wouldLeaveNoEnabledRule(
          existing.map((document) => ({
            id: document._id,
            enabled: document.enabled,
          })),
          { type: "delete", id: ruleId },
        )
      ) {
        throw new AppError(
          409,
          "LAST_ENABLED_RULE",
          "At least one enabled rule is required",
        );
      }

      const deleted = await RuleModel.findOneAndDelete({
        _id: ruleId,
        version: payload.version,
      })
        .session(session)
        .lean();

      if (!deleted) {
        const stillExists = await RuleModel.exists({ _id: ruleId }).session(
          session,
        );
        if (!stillExists) {
          throw new AppError(404, "NOT_FOUND", "Rule not found");
        }

        throw new AppError(409, "STALE_VERSION", "Rule version is stale");
      }

      await writeAudit(
        {
          actor,
          action: "rule.deleted",
          entityType: "rule",
          entityId: ruleId,
          before: serializeRule(deleted),
          after: null,
          requestId,
        },
        session,
      );
    });
  });
}
