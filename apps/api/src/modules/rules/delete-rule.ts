import { ruleDeleteSchema } from "@asset-status/shared";
import { RuleModel } from "../../db/models/rule.js";
import { AppError } from "../../http/errors.js";
import { refuseDefaultRuleDelete } from "./delete-rule-guard.js";
import { wouldLeaveNoEnabledRule } from "./enabled-rules.js";
import { withRuleWriteLock } from "./rule-write-lock.js";

export async function deleteRule(ruleId: string, input: unknown) {
  const payload = ruleDeleteSchema.parse(input);

  return withRuleWriteLock(async () => {
    const current = await RuleModel.findById(ruleId).lean();

    if (!current) {
      throw new AppError(404, "NOT_FOUND", "Rule not found");
    }

    if (refuseDefaultRuleDelete(current.isDefault)) {
      throw new AppError(409, "DEFAULT_RULE", "Default rules cannot be deleted");
    }

    if (current.version !== payload.version) {
      throw new AppError(409, "STALE_VERSION", "Rule version is stale");
    }

    const existing = await RuleModel.find().lean();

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
    }).lean();

    if (!deleted) {
      const stillExists = await RuleModel.exists({ _id: ruleId });
      if (!stillExists) {
        throw new AppError(404, "NOT_FOUND", "Rule not found");
      }

      throw new AppError(409, "STALE_VERSION", "Rule version is stale");
    }
  });
}
