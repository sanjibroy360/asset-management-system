import { RuleModel } from "../../db/models/rule.js";
import { AppError } from "../../http/errors.js";
import { serializeRule } from "./serialize-rule.js";

export async function getRule(ruleId: string) {
  try {
    const document = await RuleModel.findById(ruleId).lean();

    if (!document) {
      throw new AppError(404, "NOT_FOUND", "Rule not found");
    }

    return serializeRule(document);
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(503, "RULES_INVALID", "Stored rules are invalid");
  }
}
