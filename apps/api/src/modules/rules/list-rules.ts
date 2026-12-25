import { RuleModel } from "../../db/models/rule.js";
import { AppError } from "../../http/errors.js";
import { serializeRule } from "./serialize-rule.js";

export async function listRules() {
  try {
    const documents = await RuleModel.find().sort({ _id: 1 }).lean();

    if (documents.length === 0) {
      throw new AppError(503, "RULES_INVALID", "Stored rules are invalid");
    }

    return {
      items: documents.map((document) => serializeRule(document)),
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(503, "RULES_INVALID", "Stored rules are invalid");
  }
}
