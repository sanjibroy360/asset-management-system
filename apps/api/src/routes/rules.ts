import { Router } from "express";
import type { AppConfig } from "../config/env.js";
import { refreshAfterRuleWrite } from "../modules/recompute/refresh-after-rule-write.js";
import { createRule } from "../modules/rules/create-rule.js";
import { deleteRule } from "../modules/rules/delete-rule.js";
import { getRule } from "../modules/rules/get-rule.js";
import { listRules } from "../modules/rules/list-rules.js";
import { updateRule } from "../modules/rules/update-rule.js";

export function createRulesRouter(options: {
  clock: () => Date;
  config: AppConfig;
}) {
  const router = Router();

  router.get("/rules", async (_request, response) => {
    const result = await listRules();
    response.status(200).json(result);
  });

  router.post("/rules", async (request, response) => {
    const rule = await createRule(request.body);
    await refreshAfterRuleWrite(
      options.clock(),
      options.config.recomputeBatchSize,
    );
    response.status(201).json(rule);
  });

  router.get("/rules/:id", async (request, response) => {
    const rule = await getRule(request.params.id);
    response.status(200).json(rule);
  });

  router.patch("/rules/:id", async (request, response) => {
    const rule = await updateRule(request.params.id, request.body);
    await refreshAfterRuleWrite(
      options.clock(),
      options.config.recomputeBatchSize,
    );
    response.status(200).json(rule);
  });

  router.delete("/rules/:id", async (request, response) => {
    await deleteRule(request.params.id, request.body);
    await refreshAfterRuleWrite(
      options.clock(),
      options.config.recomputeBatchSize,
    );
    response.status(204).send();
  });

  return router;
}
