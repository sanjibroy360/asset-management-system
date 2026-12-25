import { Router } from "express";
import type { AppConfig } from "../config/env.js";
import {
  permittedRuleCreateParams,
  permittedRuleDeleteParams,
  permittedRulePatchParams,
} from "../http/permitted-params.js";
import { getAuthUser } from "../http/require-auth.js";
import { requireRole } from "../http/require-role.js";
import { refreshAfterRuleWrite } from "../modules/recompute/refresh-after-rule-write.js";
import { createRule } from "../modules/rules/create-rule.js";
import { deleteRule } from "../modules/rules/delete-rule.js";
import { getRule } from "../modules/rules/get-rule.js";
import { listRules } from "../modules/rules/list-rules.js";
import { updateRule } from "../modules/rules/update-rule.js";
import { AppError } from "../http/errors.js";

function readRuleId(value: string | string[] | undefined): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Rule not found");
  }

  return value;
}

export function createRulesRouter(options: {
  clock: () => Date;
  config: AppConfig;
}) {
  const router = Router();
  const operatorOnly = requireRole("OPERATOR");

  router.get("/rules", async (_request, response) => {
    const result = await listRules();
    response.status(200).json(result);
  });

  router.post("/rules", operatorOnly, async (request, response) => {
    const user = getAuthUser(response);
    const rule = await createRule(
      permittedRuleCreateParams(request.body),
      { id: user.id, email: user.email },
      typeof response.locals.requestId === "string"
        ? response.locals.requestId
        : null,
    );
    await refreshAfterRuleWrite(
      options.clock(),
      options.config.recomputeBatchSize,
    );
    response.status(201).json(rule);
  });

  router.get("/rules/:id", async (request, response) => {
    const rule = await getRule(readRuleId(request.params.id));
    response.status(200).json(rule);
  });

  router.patch("/rules/:id", operatorOnly, async (request, response) => {
    const user = getAuthUser(response);
    const rule = await updateRule(
      readRuleId(request.params.id),
      permittedRulePatchParams(request.body),
      { id: user.id, email: user.email },
      typeof response.locals.requestId === "string"
        ? response.locals.requestId
        : null,
    );
    await refreshAfterRuleWrite(
      options.clock(),
      options.config.recomputeBatchSize,
    );
    response.status(200).json(rule);
  });

  router.delete("/rules/:id", operatorOnly, async (request, response) => {
    const user = getAuthUser(response);
    await deleteRule(
      readRuleId(request.params.id),
      permittedRuleDeleteParams(request.body),
      { id: user.id, email: user.email },
      typeof response.locals.requestId === "string"
        ? response.locals.requestId
        : null,
    );
    await refreshAfterRuleWrite(
      options.clock(),
      options.config.recomputeBatchSize,
    );
    response.status(204).send();
  });

  return router;
}
